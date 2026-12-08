import { MEMBER_REHEARSAL_COLUMNS } from "@/lib/publicConcerts";
import { requireUser } from "@/utils/auth";
import { NextResponse } from "next/server";

/**
 * GET /api/rehearsals — every rehearsal, for a member (requireUser). Read
 * with the caller's own client: row-level security lets signed-in accounts
 * read the table ("Signed-in users read rehearsals", migration
 * 20261026192437_rehearsals_members_only.sql), so no service-role key here.
 */
export async function GET() {
  const authCheck = await requireUser();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  try {
    const { data, error } = await authCheck.supabase
      .from("rehearsals")
      .select(MEMBER_REHEARSAL_COLUMNS)
      .order("date", { ascending: true });

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Error fetching rehearsals" },
      { status: 500 },
    );
  }
}
