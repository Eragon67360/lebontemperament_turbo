// What the old « Espace de travail » explorer's routes may write (CODE-004):
// /api/files, /api/files/[id], /api/folders and /api/folders/[id]. They used
// to insert and update with the request body as it came. Each schema lists
// what components/FileExplorer/index.tsx sends (hooks/useFiles.ts,
// hooks/useFolders.ts): a file row after its upload to the `programs` bucket,
// a new folder. No screen renames or moves anything today; the PATCH schemas
// keep the two columns their DTOs name (types/files.ts). Unknown keys are
// refused with their names (parsePatchBody); `uploaded_by` and a folder's
// `path` are set by the routes, the ids and timestamps never come from a body.
//
// Types follow the SQL columns (supabase/staging/01_schema.sql): uuid ids,
// integer `size`.
import { z } from "zod";
import { fieldsPatch, id, requiredText } from "../apiFields";
import { isWorkFileStoragePath, WORK_FILE_TYPES } from "../workFiles";

/** POST /api/files: the row of a file just uploaded to the bucket. */
export const fileCreateSchema = z
  .object({
    name: requiredText,
    original_name: requiredText,
    size: z.number().int().positive(),
    mime_type: z
      .string()
      .refine((type) => Object.hasOwn(WORK_FILE_TYPES, type)),
    storage_path: z.string(),
    program_id: id,
    group_id: id,
    /** Absent (or null) at the group's root. */
    folder_id: id.nullable().optional(),
  })
  .strict()
  .superRefine((file, context) => {
    // The path the explorer uploaded to, for this program and group.
    const { storage_path, program_id, group_id } = file;
    if (
      typeof storage_path !== "string" ||
      !isWorkFileStoragePath(storage_path, program_id, group_id)
    ) {
      context.addIssue({
        code: "custom",
        path: ["storage_path"],
        message: "Chemin de fichier invalide",
      });
    }
  });

/** PATCH /api/files/[id]: rename, or move to another folder (or the root). */
export const filePatchSchema = fieldsPatch({
  name: requiredText,
  folder_id: id.nullable(),
});

/** POST /api/folders: the route builds `path` from the parent's. */
export const folderCreateSchema = z
  .object({
    name: requiredText,
    program_id: id,
    group_id: id,
    /** Absent (or null) at the group's root. */
    parent_folder_id: id.nullable().optional(),
  })
  .strict();

/** PATCH /api/folders/[id]: rename, or move under another folder. */
export const folderPatchSchema = fieldsPatch({
  name: requiredText,
  parent_folder_id: id.nullable(),
});
