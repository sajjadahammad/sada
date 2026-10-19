/**
 * What Sentry may collect. Its defaults collect nearly everything (cookies, headers, request bodies, AI inputs
 * and outputs, database values, local variables), and this app handles private voice-note transcripts. Only the
 * error message, stack and route are sent.
 */
export const SENTRY_PRIVACY = {
  tracesSampleRate: 0,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [] as never[],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
  },
};
