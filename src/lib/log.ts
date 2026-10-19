// Structured, single-line JSON logs. Every hosting platform (Vercel, Docker, a log drain) can index these,
// and the optional Sentry hook in instrumentation.ts receives the same errors.

type Ctx = Record<string, unknown>;

export function logError(scope: string, err: unknown, ctx: Ctx = {}) {
  // Supabase/PostgREST errors are plain objects with a message and code, not Error instances.
  const obj = err && typeof err === 'object' ? (err as { message?: unknown; code?: unknown }) : null;
  const e =
    err instanceof Error
      ? err
      : new Error(typeof err === 'string' ? err : typeof obj?.message === 'string' ? obj.message : JSON.stringify(err));
  if (obj && typeof obj.code === 'string') ctx = { code: obj.code, ...ctx };
  console.error(
    JSON.stringify({
      level: 'error',
      time: new Date().toISOString(),
      scope,
      message: e.message,
      name: e.name,
      stack: e.stack?.split('\n').slice(0, 6).join('\n'),
      ...ctx,
    })
  );
}

export function logWarn(scope: string, message: string, ctx: Ctx = {}) {
  console.warn(JSON.stringify({ level: 'warn', time: new Date().toISOString(), scope, message, ...ctx }));
}
