// app/api/files/route.ts
import { FILE_COLUMNS } from "@/lib/columns";
import { parsePatchBody, readJson } from "@/utils/anniversary/patchSchemas";
import { checkAuthorization } from "@/utils/auth";
import { databaseErrorResponse } from "@/utils/databaseErrors";
import { fileCreateSchema } from "@/utils/storageExplorer/apiSchemas";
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
  const folderId = searchParams.get("folderId");

  if (!programId || !groupId) {
    return NextResponse.json(
      { error: "programId and groupId are required" },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  let query = supabase
    .from("files")
    .select(FILE_COLUMNS)
    .eq("program_id", programId)
    .eq("group_id", groupId)
    .order("name");

  if (folderId) {
    query = query.eq("folder_id", folderId);
  } else {
    query = query.is("folder_id", null);
  }

  const { data, error } = await query;

  if (error) return databaseErrorResponse(error, "Failed to fetch files");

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

  // The row of the file the explorer has just uploaded; nothing else.
  const parsed = parsePatchBody(fileCreateSchema, await readJson(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: parsed.status },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("files")
    .insert([{ ...parsed.data, uploaded_by: authCheck.user.id }])
    .select(FILE_COLUMNS)
    .single();

  if (error) return databaseErrorResponse(error, "Failed to save the file");

  return NextResponse.json(data);
}
