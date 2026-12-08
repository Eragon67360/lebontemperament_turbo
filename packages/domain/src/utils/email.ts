/**
 * The one email check shared by the website, the admin and the roster import.
 *
 * Deliberately loose: one `@` with something before it, and a domain made of
 * at least two non-empty labels separated by dots. Labels cannot contain a dot,
 * so every character has exactly one way to match and the check runs in linear
 * time whatever the input (no catastrophic backtracking on long strings).
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

/** Longest address SMTP accepts (RFC 5321 path minus the angle brackets). */
export const MAX_EMAIL_LENGTH = 254;

export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_EMAIL_LENGTH &&
    EMAIL_PATTERN.test(value)
  );
}
