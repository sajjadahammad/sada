import type { Instrumentation } from 'next';
import { logError } from '@/lib/log';

// Server-side error reporting. Everything is logged as structured JSON (see lib/log.ts); when SENTRY_DSN is
// set the same errors are also sent to Sentry. Without a DSN nothing leaves the server.

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./instrumentation-node');
  }
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  logError('request', err, {
    path: request.path.split('?')[0], // never log query strings
    method: request.method,
    route: context.routePath,
    routeType: context.routeType,
    digest: typeof err === 'object' && err !== null && 'digest' in err ? String((err as { digest: unknown }).digest) : undefined,
  });

  if (process.env.SENTRY_DSN && process.env.NEXT_RUNTIME === 'nodejs') {
    const Sentry = await import('@sentry/nextjs');
    Sentry.captureRequestError(err, request, context);
  }
};
