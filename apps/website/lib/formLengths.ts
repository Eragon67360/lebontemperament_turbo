/**
 * The longest values the forms that send e-mail accept, in characters
 * (UTF-16 code units, as the browser's `maxLength` counts them). The routes
 * answer 400 beyond them; the website's own fields stop there. The app's
 * support form stops its message at 2,000 characters and picks its subject
 * from a short list, well within these.
 */
export const FORM_MAX_LENGTH = {
  /** A first name, a last name, a memory's « name ». */
  name: 100,
  email: 320,
  subject: 200,
  message: 5000,
  /** An anniversary memory, published on /40-ans once approved. */
  memoryMessage: 3000,
} as const;

/** Whether `value` is text longer than `max` (anything else is not). */
export function isTooLong(value: unknown, max: number): boolean {
  return typeof value === "string" && value.length > max;
}
