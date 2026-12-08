/**
 * Redirect answer of the OAuth callback.
 *
 * The Location is a path on the same site, never built from `request.url`:
 * behind the self-hosted proxy `request.url` carries the container's bind
 * address (`https://0.0.0.0:3000`), which sent members who signed in with
 * Google to a dead address. A relative Location is resolved by the browser
 * against the address it actually used. Cookies set through `cookies()` by
 * the Supabase client are still added to this response by Next.js.
 */
export function callbackRedirect(path: string): Response {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("callbackRedirect only accepts a path on this site");
  }
  return new Response(null, { status: 307, headers: { Location: path } });
}
