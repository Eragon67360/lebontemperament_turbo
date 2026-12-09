// The check of the scheduled routes' caller (POST /api/cron/…): the GitHub
// workflow sends `Authorization: Bearer <CRON_SECRET>`. Without a configured
// secret nothing gets in, so a deployment that lost the variable refuses
// every call instead of accepting any.
import { timingSafeEqual } from "node:crypto";

/** Whether `authorization` is `Bearer <secret>`, compared in constant time. */
export function hasCronSecret(
  authorization: string | null | undefined,
  secret: string | undefined,
): boolean {
  if (!secret) return false;
  const given = Buffer.from(authorization ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
