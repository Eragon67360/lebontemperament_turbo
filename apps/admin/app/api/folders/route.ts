// app/api/folders/route.ts
import { FOLDER_COLUMNS } from "@/lib/columns";
import { parsePatchBody, readJson } from "@/utils/anniversary/patchSchemas";
import { checkAuthorization } from "@/utils/auth";
import { databaseErrorResponse } from "@/utils/databaseErrors";
import { folderCreateSchema } from "@/utils/storageExplorer/apiSchemas";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  const { searchParams } = new URL(request.url);
  const programId = searchParams.get("programId");
  const groupId = searchParams.get("groupId");

  if (!programId || !groupId) {
    return NextResponse.json(
      { error: "programId and groupId are required" },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  const query = supabase
    .from("folders")
    .select(FOLDER_COLUMNS)
    .eq("program_id", programId)
    .eq("group_id", groupId)
    .order("name");

  const { data, error } = await query;

  if (error) return databaseErrorResponse(error, "Failed to fetch folders");

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  // A name, its program and group, and the parent folder; nothing else.
  const parsed = parsePatchBody(folderCreateSchema, await readJson(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: parsed.status },
    );
  }
  const folder = parsed.data;

  const supabase = await createClient();

  // Generate path based on parent folder
  let path = folder.name;
  if (folder.parent_folder_id) {
    const { data: parentFolder } = await supabase
      .from("folders")
      .select("path")
      .eq("id", folder.parent_folder_id)
      .single();
    if (parentFolder) {
      path = `${parentFolder.path}/${folder.name}`;
    }
  }

  const { data, error } = await supabase
    .from("folders")
    .insert([{ ...folder, path }])
    .select(FOLDER_COLUMNS)
    .single();

  if (error) return databaseErrorResponse(error, "Failed to create the folder");

  return NextResponse.json(data);
}
