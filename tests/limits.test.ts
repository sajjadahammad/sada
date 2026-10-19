import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createFakeDb, type FakeDb, type Reply } from './helpers/fake-db';
import { okRpc } from './helpers/rpc';

const h = vi.hoisted(() => ({ db: null as unknown as FakeDb }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => h.db.client }));

import { acquireRun, addUsage, checkRateLimit, getUsageToday, LIMITS } from '@/lib/limits';

const broken: Reply = { error: { message: 'function not found', code: 'PGRST202' } };
const brokenRpc = () => broken;
let n = 0;
const uniq = (p: string) => `${p}-${++n}-${Math.random().toString(36).slice(2)}`; // fallback state is per process

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  h.db = createFakeDb(() => ({ data: [] }), okRpc());
});

describe('with the SQL functions installed', () => {
  it('rate limit follows the database answer', async () => {
    h.db = createFakeDb(undefined, okRpc({ check_rate_limit: { data: false } }));
    expect(await checkRateLimit('k', 5, 60)).toBe(false);
    h.db = createFakeDb(undefined, okRpc({ check_rate_limit: { data: true } }));
    expect(await checkRateLimit('k', 5, 60)).toBe(true);
    expect(h.db.rpcCalls[0]).toEqual({ name: 'check_rate_limit', args: { p_key: 'k', p_limit: 5, p_window_seconds: 60 } });
  });

  it('leases a run slot and releases it once, even if release is called twice', async () => {
    const lease = await acquireRun(uniq('u'));
    expect(lease).not.toBeNull();
    await lease!.release();
    await lease!.release();
    expect(h.db.rpcCalls.filter((c) => c.name === 'release_run')).toHaveLength(1);
  });

  it('returns null when the user has no free slot', async () => {
    h.db = createFakeDb(undefined, okRpc({ acquire_run: { data: null } }));
    expect(await acquireRun(uniq('u'))).toBeNull();
  });

  it('reads usage from the database', async () => {
    h.db = createFakeDb(undefined, okRpc({ get_usage: { data: [{ user_tokens: '150', total_tokens: '900' }] } }));
    expect(await getUsageToday('u')).toEqual({ user: 150, total: 900 });
  });

  it('records usage, rounded, and ignores empty amounts', async () => {
    await addUsage('u', 12.6);
    await addUsage('u', 0);
    await addUsage('u', -5);
    await addUsage('u', undefined);
    expect(h.db.rpcCalls).toEqual([{ name: 'add_usage', args: { p_user: 'u', p_tokens: 13 } }]);
  });
});

describe('before schema.sql has been re-run (functions missing)', () => {
  beforeEach(() => {
    h.db = createFakeDb(() => ({ data: [] }), brokenRpc);
  });

  it('still rate-limits, per process', async () => {
    const key = uniq('rl');
    expect([await checkRateLimit(key, 2, 60), await checkRateLimit(key, 2, 60), await checkRateLimit(key, 2, 60)]).toEqual([true, true, false]);
    expect(await checkRateLimit(uniq('other'), 2, 60)).toBe(true); // keys are independent
  });

  it('still caps simultaneous runs per user, and frees a slot on release', async () => {
    const user = uniq('runs');
    const leases = [];
    for (let i = 0; i < LIMITS.maxActiveRuns; i++) leases.push(await acquireRun(user));
    expect(leases.every(Boolean)).toBe(true);
    expect(await acquireRun(user)).toBeNull();
    await leases[0]!.release();
    expect(await acquireRun(user)).not.toBeNull();
  });

  it('does not block people just because accounting is unavailable', async () => {
    expect(await getUsageToday('u')).toEqual({ user: 0, total: 0 });
    await expect(addUsage('u', 100)).resolves.toBeUndefined();
  });

  it('logs the problem once instead of on every request', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await checkRateLimit(uniq('a'), 1, 60);
    await checkRateLimit(uniq('b'), 1, 60);
    await getUsageToday('u');
    expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
  });
});
