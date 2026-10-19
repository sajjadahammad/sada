import { logError } from '@/lib/log';
import { SENTRY_PRIVACY } from '@/lib/sentry-options';

// Node.js-only setup, loaded from instrumentation.ts. Kept in its own file because `process.on` does not exist in
// the Edge runtime that Next also analyses instrumentation.ts for.

const g = globalThis as unknown as { __sadaProcessHooks?: boolean };

// Dev reloads call register() again; install the process hooks once.
if (!g.__sadaProcessHooks) {
  g.__sadaProcessHooks = true;
  process.on('unhandledRejection', (reason) => logError('unhandled-rejection', reason));
  process.on('uncaughtException', (err) => logError('uncaught-exception', err));
}

if (process.env.SENTRY_DSN) {
  import('@sentry/nextjs').then((Sentry) =>
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
      ...SENTRY_PRIVACY,
    })
  );
}
