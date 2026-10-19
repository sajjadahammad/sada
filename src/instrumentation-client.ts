import { SENTRY_PRIVACY } from '@/lib/sentry-options';

// Browser-side error reporting. Only active when NEXT_PUBLIC_SENTRY_DSN is set; otherwise this file does nothing.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  import('@sentry/nextjs')
    .then((Sentry) =>
      Sentry.init({
        dsn,
        environment: process.env.NODE_ENV,
        ...SENTRY_PRIVACY,
      })
    )
    .catch(() => {
      // reporting must never break the app
    });
}
