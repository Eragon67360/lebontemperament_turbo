/**
 * The visitor's IP address, as the reverse proxy in front of the server
 * reports it: `x-real-ip` (Traefik sets it from the connection it
 * received), else the last entry of `x-forwarded-for`, the one the nearest
 * proxy appended (the entries before it are whatever the client sent).
 * Null when neither is there (local development).
 *
 * Used for the forms' rate limits (lib/formRateLimit.ts) and the delivery
 * codes' attempt counter (app/l/[code]/page.tsx).
 */
export function clientIp(headers: Headers): string | null {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .at(-1);
  return forwarded || null;
}
