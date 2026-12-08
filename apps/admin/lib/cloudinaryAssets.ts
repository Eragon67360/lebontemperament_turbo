// Deleting the Cloudinary file of a row the admin deletes (campaign photos,
// audio, documents and video thumbnails; concert story images). The public id
// comes from the row, so it is deleted only when it names a file in the
// folders that screen uploads to (utils/uploads.ts); any other value is kept
// and logged. Never throws: the row goes either way.
import { cloudinary } from "@/lib/cloudinary";

export type CloudinaryResourceType = "image" | "raw";

type Destroy = (
  publicId: string,
  options: { resource_type: CloudinaryResourceType },
) => Promise<unknown>;

const cloudinaryDestroy: Destroy = (publicId, options) =>
  cloudinary.uploader.destroy(publicId, options);

export type AssetOutcome = "none" | "deleted" | "kept" | "failed";

export async function destroyUploadedAsset(
  publicId: string | null | undefined,
  options: {
    resourceType: CloudinaryResourceType;
    /** Whether the value names a file this screen uploaded. */
    isOwn: (publicId: string) => boolean;
  },
  destroy: Destroy = cloudinaryDestroy,
): Promise<AssetOutcome> {
  if (!publicId) return "none";
  if (!options.isOwn(publicId)) {
    console.warn(
      "Cloudinary file kept: outside the folders this screen uploads to:",
      publicId,
    );
    return "kept";
  }
  try {
    await destroy(publicId, { resource_type: options.resourceType });
    return "deleted";
  } catch (error) {
    console.error(`Cloudinary file ${publicId} not deleted:`, error);
    return "failed";
  }
}
