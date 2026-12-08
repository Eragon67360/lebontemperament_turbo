// What the « Histoires de concerts » routes may write (CODE-004):
// POST /api/projects, PUT /api/projects?id= and PUT /api/projects/[id]. They
// used to insert and update with the request body as it came. Each schema
// lists what the page sends (app/dashboard/public/concerts/projets/page.tsx):
// the story dialog (components/projects/ProjectDialog.tsx: the form's fields,
// the images it has just uploaded, `display_order` for a new story) and the
// reorder's `{ display_order }` (hooks/useProjects.ts `writeProjectOrder`).
// Unknown keys are refused with their names (parsePatchBody); `id`,
// `press_articles` (written by the one-off import only) and the timestamps
// are never written from a body.
//
// Types follow packages/domain/src/database.types.ts: `name`, `slug` and
// `date` are NOT NULL, the dialog sends `null` for the other cleared texts.
import { z } from "zod";
import { fieldsPatch, isoDate, link, requiredText } from "../apiFields";
import { SLUG_PATTERN } from "../formSchemas";

const optionalText = z.string().nullable();

/**
 * An image the dialog has just uploaded: the public id /api/cloudinary-upload
 * answered. Only its type is checked here; deleting a story deletes an image
 * only when it sits under Site/concerts (lib/cloudinaryAssets.ts).
 */
const image = z.string().trim().min(1);

const projectFields = {
  name: requiredText,
  sub_name: optionalText,
  slug: z.string().regex(SLUG_PATTERN),
  date: isoDate,
  author_name: optionalText,
  explanation: optionalText,
  text1: optionalText,
  text2: optionalText,
  banniere_photographer_name: optionalText,
  banniere_photographer_url: link.nullable(),
  image2_photographer_name: optionalText,
  image2_photographer_url: link.nullable(),
  image3_photographer_name: optionalText,
  image3_photographer_url: link.nullable(),
  image,
  banniere: image,
  image2: image,
  image3: image,
  display_order: z.number().int().nonnegative(),
};

/** POST /api/projects: name, slug and date required. */
const { name, slug, date, ...otherFields } = projectFields;
export const projectCreateSchema = z
  .object(otherFields)
  .partial()
  .extend({ name, slug, date })
  .strict();

/** PUT /api/projects/[id] (and ?id=): at least one field; the id is in the URL. */
export const projectPatchSchema = fieldsPatch(projectFields);
