import { isProductionDeploy } from "@repo/domain/utils/deployEnv";
import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Options of the Supabase session cookies, merged by @supabase/ssr over its
 * defaults (path /, SameSite=Lax, not HttpOnly: the browser client reads
 * them). In production they are also Secure: sent over HTTPS only.
 *
 * The server factories (utils/supabase/server.ts, middleware.ts) know
 * production from APP_ENV (`isProductionDeploy`); the browser can't read it,
 * so the browser client (client.ts) uses `browserCookieOptions`.
 */
export function serverCookieOptions(
  env: NodeJS.ProcessEnv = process.env,
): CookieOptionsWithName | undefined {
  return isProductionDeploy(env) ? { secure: true } : undefined;
}

/** In the browser: Secure whenever the page itself is served over HTTPS. */
export function browserCookieOptions(
  protocol: string | undefined = typeof window === "undefined"
    ? undefined
    : window.location.protocol,
): CookieOptionsWithName | undefined {
  return protocol === "https:" ? { secure: true } : undefined;
}
