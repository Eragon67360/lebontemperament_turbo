import { NextResponse, type NextRequest } from "next/server";

/**
 * The bare domain (`lebontemperament.com`) is served by the website itself,
 * not redirected by the hosting: it must answer the app-link files
 * `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`
 * with a 200 (Android App Links and iOS Universal Links refuse a redirected
 * file). Every other path goes to www with a 308. This runs in the proxy
 * (proxy.ts), not in next.config.js `redirects()`, because Next sends a
 * config redirect without the response headers, and the bare domain's
 * answer must carry Strict-Transport-Security too.
 */
export const BARE_DOMAIN = "lebontemperament.com";
export const WWW_ORIGIN = "https://www.lebontemperament.com";

/** HTTPS only for two years, as next.config.js sends on every page. */
export const HSTS = "max-age=63072000";

/** The request's host name, without port, in lower case. */
function hostName(request: NextRequest): string | undefined {
  return request.headers.get("host")?.split(":", 1)[0]?.toLowerCase();
}

/**
 * The bare domain's 308 to the same path and query on www, with HSTS in
 * production; null for any other host and for `/.well-known/*`.
 */
export function bareDomainRedirect(
  request: NextRequest,
  production: boolean,
): NextResponse | null {
  if (hostName(request) !== BARE_DOMAIN) return null;
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/.well-known/")) return null;

  const response = NextResponse.redirect(
    `${WWW_ORIGIN}${pathname}${search}`,
    308,
  );
  if (production) response.headers.set("Strict-Transport-Security", HSTS);
  return response;
}
