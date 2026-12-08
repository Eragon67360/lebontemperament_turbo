// app/api/projects/[id]/route.ts
import { destroyUploadedAsset } from "@/lib/cloudinaryAssets";
import { PROJECT_COLUMNS } from "@/lib/columns";
import { checkAuthorization } from "@/utils/auth";
import {
  REVALIDATE,
  revalidateWebsiteAfterResponse,
} from "@/utils/revalidateWebsite";
import { createClient } from "@/utils/supabase/server";
import { isProjectImagePublicId } from "@/utils/uploads";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const supabase = await createClient();
    const { id } = await params;
    const { data: project, error } = await supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .eq("id", id)
      .single();

    if (error) throw error;

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching project" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const supabase = await createClient();
    const { id } = await params;
    const json = await request.json();

    const { data, error } = await supabase
      .from("projects")
      .update(json)
      .eq("id", id)
      .select(PROJECT_COLUMNS)
      .single();

    if (error) throw error;

    revalidateWebsiteAfterResponse(REVALIDATE.stories);
    return NextResponse.json(data);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error updating project" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const supabase = await createClient();
    const { id } = await params;

    // First, get the project to retrieve image paths
    const { data: project, error: fetchError } = await supabase
      .from("projects")
      .select("image, banniere, image2, image3")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    // Delete its images from Cloudinary, when they sit where the story
    // dialog uploads (Site/concerts/…). Anything else stays, such as the
    // Site/home/concerts images the one-off import pointed at, which the
    // website shows elsewhere too.
    await Promise.all(
      [project?.image, project?.banniere, project?.image2, project?.image3].map(
        (publicId) =>
          destroyUploadedAsset(publicId, {
            resourceType: "image",
            isOwn: isProjectImagePublicId,
          }),
      ),
    );

    // Delete from database
    const { error } = await supabase.from("projects").delete().eq("id", id);

    if (error) throw error;

    revalidateWebsiteAfterResponse(REVALIDATE.stories);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error deleting project" },
      { status: 500 },
    );
  }
}
