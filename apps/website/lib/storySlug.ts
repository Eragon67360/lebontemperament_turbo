/**
 * What a concert story's address (`/concerts/<slug>`) can look like: lower
 * case letters, digits and dashes, at most 120 characters. The admin's form
 * writes stricter slugs (no leading, trailing or double dash), and the
 * stories imported from the former projects.json match too. Anything else
 * is answered 404 before any database read.
 */
export const STORY_SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

/** Whether `slug` can be a concert story's slug (see STORY_SLUG_PATTERN). */
export function isStorySlug(slug: unknown): slug is string {
  return typeof slug === "string" && STORY_SLUG_PATTERN.test(slug);
}
