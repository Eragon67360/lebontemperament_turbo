// `fetch` with a deadline, for every call to a service outside Supabase
// (OSRM, the SMS relay, Twilio, FCM, Google). Without one, a server that
// accepts the connection and then says nothing keeps the function waiting
// until the platform stops it, with whatever it was doing half done.

/** OSRM's public server: a route or a trip is answered in well under a second. */
export const OSRM_TIMEOUT_MS = 10_000;
/** The SMS relay and Twilio: one small POST per SMS. */
export const SMS_TIMEOUT_MS = 15_000;
/** FCM (one push) and Google's OAuth token endpoint. */
export const GOOGLE_AUTH_TIMEOUT_MS = 10_000;
export const FCM_TIMEOUT_MS = 10_000;
/** One page of Drive files or Calendar events, or one Calendar update. */
export const GOOGLE_API_TIMEOUT_MS = 20_000;

/**
 * Like `fetch`, but gives up after `timeoutMs`: the returned promise rejects
 * with a `TimeoutError` (see `isTimeout`). The deadline also covers reading
 * the body. A `signal` already in `init` still aborts the call.
 */
export function fetchWithTimeout(
  timeoutMs: number,
  url: string,
  init: RequestInit = {},
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<Response> {
  const deadline = AbortSignal.timeout(timeoutMs);
  const signal = init.signal
    ? AbortSignal.any([init.signal, deadline])
    : deadline;
  return fetchImpl(url, { ...init, signal });
}

/** Whether the error is a `fetchWithTimeout` deadline. */
export function isTimeout(err: unknown): boolean {
  return err instanceof DOMException && err.name === "TimeoutError";
}
