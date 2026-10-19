/**
 * Only same-site paths. An open redirect after login would turn a trusted email link into a phishing hop,
 * so anything that isn't a plain "/some/path" falls back to the app home.
 */
export const safeNext = (next: string | null | undefined): string =>
  next && /^\/(?!\/)[A-Za-z0-9_\-/]*$/.test(next) ? next : '/notes';
