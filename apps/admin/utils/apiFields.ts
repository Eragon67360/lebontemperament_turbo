// Field rules shared by the request-body schemas of the admin's API routes
// (CODE-004). Each route parses its body with `parsePatchBody`
// (utils/anniversary/patchSchemas.ts): unknown keys are refused by name, wrong
// types by field, and only what the schema lists reaches the database. The
// concerts and campaign schemas (#471, #489) keep their own copies.
import { z } from "zod";

/** A row id: Postgres `uuid` columns. */
export const id = z.guid();

/** A `date` column as the forms send it: « 2026-10-26 ». */
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** A `time` column: « 19:30 » from `<input type="time">`, « 19:30:00 » read back. */
export const clockTime = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/);

/** A NOT NULL text the form requires: trimmed, never empty. */
export const requiredText = z.string().trim().min(1);

/** The schemes a stored link may start with. */
export const LINK_SCHEMES: readonly string[] = [
  "http",
  "https",
  "mailto",
  "tel",
];

/** A scheme at the start of a link: « https: », « mailto: ». */
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/**
 * Whether a link the website, the app or the admin opens has an allowed
 * scheme (`LINK_SCHEMES`), or none at all: an empty value or a path is kept
 * as written, since older rows may hold one. The scheme is read as a browser
 * reads it: tabs and line breaks anywhere, and spaces or control characters
 * in front, are ignored.
 */
export function hasAllowedLinkScheme(value: string): boolean {
  const compact = value.replace(/[\t\n\r]/g, "");
  let start = 0;
  while (start < compact.length && compact.charCodeAt(start) <= 0x20) start++;
  const scheme = SCHEME.exec(compact.slice(start))?.[1];
  return scheme === undefined || LINK_SCHEMES.includes(scheme.toLowerCase());
}

/** A link column (`events.link`, `concerts.related_link`, credits, videos). */
export const link = z.string().refine(hasAllowedLinkScheme, {
  message: "Le lien doit commencer par https://",
});

const NO_CHANGE = "Aucun champ à modifier";

function optional<T extends Record<string, z.ZodType>>(fields: T) {
  return Object.fromEntries(
    Object.entries(fields).map(([key, schema]) => [key, schema.optional()]),
  ) as { [K in keyof T]: z.ZodOptional<T[K]> };
}

/** A PATCH body whose row is named in the path: some of `fields`, nothing else. */
export function fieldsPatch<T extends Record<string, z.ZodType>>(fields: T) {
  return z
    .object(optional(fields))
    .strict()
    .refine((body) => Object.keys(body).length > 0, { message: NO_CHANGE });
}

/** A PATCH body naming its row: `{ id, …some of fields }`, nothing else. */
export function rowPatch<T extends Record<string, z.ZodType>>(fields: T) {
  return z
    .object({ id, ...optional(fields) })
    .strict()
    .refine((body) => Object.keys(body).length > 1, { message: NO_CHANGE });
}

/** A DELETE body: `{ id }`. */
export const idBody = z.object({ id }).strict();
