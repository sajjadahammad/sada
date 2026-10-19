/** Report an error caught by a React error boundary. Console always; Sentry too when a DSN is configured. */
export function reportClientError(error: unknown) {
  console.error(error);
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    import('@sentry/nextjs').then((Sentry) => Sentry.captureException(error)).catch(() => {});
  }
}
