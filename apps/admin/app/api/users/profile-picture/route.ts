// app/api/users/profile-picture/route.ts
//
// A member's photo, changed by an admin (« Membres »). The new file is
// uploaded and the profile points at it before the previous file is removed,
// so a failed upload leaves the photo as it was. Only the member's own
// upload is ever removed (`ownProfilePictureFile`: a URL of the profile
// pictures bucket naming `<user id>_<timestamp>.<ext>`); any other stored
// value, malformed or not, is left alone.
import { checkAuthorization } from "@/utils/auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { isUuid, UPLOAD_RULES, validateUpload } from "@/utils/uploads";
import {
  ownProfilePictureFile,
  PROFILE_PICTURE_BUCKET,
  profilePictureFileName,
} from "@repo/domain/utils/profilePicture";
import { NextResponse } from "next/server";

const PROFILE_NOT_FOUND = { error: "Profil introuvable" };

// Upload profile picture
export async function POST(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const userId = formData.get("userId");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // The id names the stored file, so it must be a plain UUID.
    if (!isUuid(userId)) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 },
      );
    }

    // JPEG, PNG, WebP, GIF, AVIF (no SVG), 5 MB max.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateUpload(file, bytes, UPLOAD_RULES.profilePicture);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const supabase = await createClient();
    const supabaseAdmin = createAdminClient();
    const bucket = () => supabase.storage.from(PROFILE_PICTURE_BUCKET);

    const { data: existingProfile, error: readError } = await supabaseAdmin
      .from("profiles")
      .select("profile_picture_url")
      .eq("id", userId)
      .maybeSingle();
    if (readError) {
      console.error("Profile read error:", readError);
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
    if (!existingProfile) {
      return NextResponse.json(PROFILE_NOT_FOUND, { status: 404 });
    }

    // Extension and content type come from the validated type.
    const fileName = profilePictureFileName(userId, check.extension);

    // 1. The new file.
    const { error: uploadError } = await bucket().upload(fileName, bytes, {
      cacheControl: "3600",
      contentType: check.mimeType,
      upsert: false,
    });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 },
      );
    }

    // 2. The profile points at it.
    const {
      data: { publicUrl },
    } = bucket().getPublicUrl(fileName);

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ profile_picture_url: publicUrl })
      .eq("id", userId);

    if (updateError) {
      // The previous photo stays; the new file goes.
      await bucket().remove([fileName]);
      console.error("Update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 },
      );
    }

    // 3. The previous file, when it is the member's own upload.
    const previous = ownProfilePictureFile(
      existingProfile.profile_picture_url,
      userId,
    );
    if (previous && previous !== fileName) {
      const { error: removeError } = await bucket().remove([previous]);
      // The new photo is saved either way; an orphan file is harmless.
      if (removeError) console.error("Old photo not removed:", removeError);
    }

    return NextResponse.json({ url: publicUrl });
  } catch (error) {
    console.error("Profile picture upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

// Delete profile picture
export async function DELETE(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!isUuid(userId)) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const supabaseAdmin = createAdminClient();

    // Get current profile picture URL
    const { data: profile, error: readError } = await supabaseAdmin
      .from("profiles")
      .select("profile_picture_url")
      .eq("id", userId)
      .maybeSingle();
    if (readError) {
      console.error("Profile read error:", readError);
      return NextResponse.json({ error: "Delete failed" }, { status: 500 });
    }
    if (!profile) {
      return NextResponse.json(PROFILE_NOT_FOUND, { status: 404 });
    }

    // The profile first: if this fails, the photo is still there.
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ profile_picture_url: null })
      .eq("id", userId);

    if (updateError) {
      console.error("Update error:", updateError);
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 },
      );
    }

    // Then the file, when it is the member's own upload.
    const previous = ownProfilePictureFile(profile.profile_picture_url, userId);
    if (previous) {
      const { error: removeError } = await supabase.storage
        .from(PROFILE_PICTURE_BUCKET)
        .remove([previous]);
      if (removeError) console.error("Delete error:", removeError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Profile picture delete error:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
