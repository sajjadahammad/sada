import { createAdminClient } from '@/lib/supabase/admin';
import { logError } from '@/lib/log';

// Usage limits shared by every server instance. State lives in Postgres (see schema.sql, section 7) so a
// restart, a second instance or a serverless cold start can't reset or bypass it.
//
// If the SQL functions are not installed yet, each check degrades to a per-process fallback and logs once,
// so a missing migration never takes the app down. Re-run supabase/schema.sql to enable the shared limits.

const num = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

export const LIMITS = {
  /** Chat requests per user per minute. */
  requestsPerMinute: num('RATE_LIMIT_PER_MINUTE', 20),
  /** Chats answering at the same time, per user. */
  maxActiveRuns: num('MAX_ACTIVE_RUNS', 3),
  /** A run lease expires on its own so a crashed instance can't block a user forever. */
  runLeaseSeconds: num('RUN_LEASE_SECONDS', 300),
  /** Model tokens one user may spend per UTC day. */
  userDailyTokens: num('USER_DAILY_TOKEN_LIMIT', 400_000),
  /** Lifetime model tokens per conversation. */
  conversationTokens: num('CONVERSATION_TOKEN_LIMIT', 100_000),
  /**
   * Model tokens all users together may spend per UTC day. IFM caps one API key at 10M tokens/day and then
   * answers 429 to everybody, so stop admitting new work a little before that.
   */
  globalDailyTokens: num('GLOBAL_DAILY_TOKEN_BUDGET', 8_000_000),
};

let warned = false;
function degraded(what: string, error: unknown) {
  if (!warned) {
    warned = true;
    logError('limits', error, { note: `${what}: shared limits unavailable, using per-process fallback. Re-run supabase/schema.sql.` });
  }
}

// ---- per-process fallback (single instance only)
const localHits = new Map<string, number[]>();
const localRuns = new Map<string, number>();

function localRateLimit(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  const recent = (localHits.get(key) ?? []).filter((t) => now - t < windowSeconds * 1000);
  if (recent.length >= limit) {
    localHits.set(key, recent);
    return false;
  }
  recent.push(now);
  localHits.set(key, recent);
  return true;
}

/** true = the request may proceed. */
export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().rpc('check_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data === true;
  } catch (err) {
    degraded('check_rate_limit', err);
    return localRateLimit(key, limit, windowSeconds);
  }
}

export interface RunLease {
  release: () => Promise<void>;
}

/** Take one of the user's concurrent-run slots, or null when they are all in use. */
export async function acquireRun(userId: string): Promise<RunLease | null> {
  try {
    const { data, error } = await createAdminClient().rpc('acquire_run', {
      p_user: userId,
      p_max: LIMITS.maxActiveRuns,
      p_ttl_seconds: LIMITS.runLeaseSeconds,
    });
    if (error) throw error;
    if (!data) return null;
    const id = data as string;
    let released = false;
    return {
      release: async () => {
        if (released) return;
        released = true;
        const res = await createAdminClient().rpc('release_run', { p_id: id });
        if (res.error) logError('limits', res.error, { note: 'release_run failed; the lease will expire on its own' });
      },
    };
  } catch (err) {
    degraded('acquire_run', err);
    if ((localRuns.get(userId) ?? 0) >= LIMITS.maxActiveRuns) return null;
    localRuns.set(userId, (localRuns.get(userId) ?? 0) + 1);
    let released = false;
    return {
      release: async () => {
        if (released) return;
        released = true;
        const n = (localRuns.get(userId) ?? 1) - 1;
        if (n <= 0) localRuns.delete(userId);
        else localRuns.set(userId, n);
      },
    };
  }
}

export interface Usage {
  user: number;
  total: number;
}

export async function getUsageToday(userId: string): Promise<Usage> {
  try {
    const { data, error } = await createAdminClient().rpc('get_usage', { p_user: userId });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return { user: Number(row?.user_tokens ?? 0), total: Number(row?.total_tokens ?? 0) };
  } catch (err) {
    degraded('get_usage', err);
    return { user: 0, total: 0 }; // fail open: don't block people because accounting is unavailable
  }
}

export async function addUsage(userId: string, tokens: number | undefined): Promise<void> {
  if (!tokens || tokens <= 0) return;
  try {
    const { error } = await createAdminClient().rpc('add_usage', { p_user: userId, p_tokens: Math.round(tokens) });
    if (error) throw error;
  } catch (err) {
    degraded('add_usage', err);
  }
}

export type QuotaVerdict = { ok: true } | { ok: false; code: 'quota_user' | 'quota_global'; message: string };

/** Decide whether a user may start another model run today. */
export function checkQuota(usage: Usage): QuotaVerdict {
  if (usage.total >= LIMITS.globalDailyTokens) {
    return {
      ok: false,
      code: 'quota_global',
      message: 'Sada has reached its daily AI capacity. Please try again after midnight UTC.',
    };
  }
  if (usage.user >= LIMITS.userDailyTokens) {
    return {
      ok: false,
      code: 'quota_user',
      message: `You have used your daily AI allowance (${LIMITS.userDailyTokens.toLocaleString('en-US')} tokens). It resets at midnight UTC.`,
    };
  }
  return { ok: true };
}

/** Conversation accounting fails closed so a missing migration cannot bypass this budget. */
export async function getConversationUsage(userId: string, conversationId: string): Promise<number> {
  const { data, error } = await createAdminClient().rpc('get_conversation_usage', { p_user: userId, p_conversation: conversationId });
  if (error) throw new Error('Conversation accounting unavailable. Re-run supabase/schema.sql.');
  return Number(data ?? 0);
}

export async function addConversationUsage(userId: string, conversationId: string, tokens: number): Promise<void> {
  if (tokens <= 0) return;
  const { error } = await createAdminClient().rpc('add_conversation_usage', {
    p_user: userId, p_conversation: conversationId, p_tokens: Math.round(tokens),
  });
  if (error) throw new Error('Could not record conversation usage');
}
