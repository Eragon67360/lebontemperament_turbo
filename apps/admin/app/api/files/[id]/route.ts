// app/api/files/[id]/route.ts
import { FILE_COLUMNS } from "@/lib/columns";
import { parsePatchBody, readJson } from "@/utils/anniversary/patchSchemas";
import { checkAuthorization } from "@/utils/auth";
import { databaseErrorResponse } from "@/utils/databaseErrors";
import { filePatchSchema } from "@/utils/storageExplorer/apiSchemas";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  // A new name or folder; nothing else.
  const parsed = parsePatchBody(filePatchSchema, await readJson(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: parsed.status },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("files")
    .update(parsed.data)
    .eq("id", id)
    .select(FILE_COLUMNS)
    .single();

  if (error) return databaseErrorResponse(error, "Failed to update the file");

  return NextResponse.json(data);
}

export async function DELETE(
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
  const { id } = await params;
  const supabase = await createClient();

  // First get the file to get its storage path
  const { data: file, error: fetchError } = await supabase
    .from("files")
    .select("storage_path")
    .eq("id", id)
    .single();

  if (fetchError) {
    return databaseErrorResponse(fetchError, "Failed to delete the file");
  }

  // Delete from storage
  const { error: storageError } = await supabase.storage
    .from("programs")
    .remove([file.storage_path]);

  if (storageError) {
    console.error("Failed to delete the stored file:", storageError);
    return NextResponse.json(
      { error: "Failed to delete the file" },
      { status: 500 },
    );
  }

  // Delete from database
  const { error } = await supabase.from("files").delete().eq("id", id);

  if (error) return databaseErrorResponse(error, "Failed to delete the file");

  return NextResponse.json({ success: true });
}
