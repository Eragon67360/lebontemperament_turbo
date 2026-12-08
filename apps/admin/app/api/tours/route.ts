import { TOUR_COLUMNS } from "@/lib/columns";
import { parsePatchBody, readJson } from "@/utils/anniversary/patchSchemas";
import { checkAuthorization } from "@/utils/auth";
import { tourCreateSchema, tourPatchSchema } from "@/utils/concerts/apiSchemas";
import { databaseErrorResponse } from "@/utils/databaseErrors";
import {
  REVALIDATE,
  revalidateWebsiteAfterResponse,
} from "@/utils/revalidateWebsite";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tours")
    .select(
      `
      *,
      concerts:concerts(count)
    `,
    )
    .order("created_at", { ascending: false });

  if (error) {
    return databaseErrorResponse(
      error,
      "Erreur lors du chargement des tournées",
    );
  }

  const toursWithCount = data?.map((tour) => ({
    ...tour,
    concert_count: tour.concerts?.[0]?.count || 0,
  }));

  return NextResponse.json(toursWithCount);
}

export async function POST(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  // Only the columns the tour dialog sends (#489).
  const parsed = parsePatchBody(tourCreateSchema, await readJson(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: parsed.status },
    );
  }
  const tour = parsed.data;
  const supabase = await createClient();

  try {
    const { data: newTour, error: tourError } = await supabase
      .from("tours")
      .insert([
        {
          ...tour,
          created_by: authCheck?.user?.id,
          is_active: tour.is_active ?? true,
        },
      ])
      .select(TOUR_COLUMNS)
      .single();

    if (tourError) throw tourError;

    // Log the activity
    const { error: activityError } = await supabase.from("activities").insert({
      type: "tour_created",
      user_id: authCheck?.user?.id,
      target_id: newTour.id,
      title: "Nouvelle tournée",
      description: `Tournée "${newTour.name}" créée`,
      metadata: {
        tour_id: newTour.id,
        tour_name: newTour.name,
        tour_context: newTour.context,
      },
    });

    if (activityError) {
      console.error("Error logging activity:", activityError);
    }

    revalidateWebsiteAfterResponse(REVALIDATE.agenda);
    return NextResponse.json(newTour);
  } catch (error) {
    console.error("Error creating tour:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la tournée" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  // Only the columns the screen edits (#489): unknown keys are refused.
  const parsed = parsePatchBody(tourPatchSchema, await readJson(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: parsed.status },
    );
  }
  const { id, ...updateData } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tours")
    .update(updateData)
    .eq("id", id)
    .select(TOUR_COLUMNS)
    .single();

  if (error) {
    return databaseErrorResponse(
      error,
      "Erreur lors de la modification de la tournée",
    );
  }

  revalidateWebsiteAfterResponse(REVALIDATE.agenda);
  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const authCheck = await checkAuthorization();
  if (!authCheck.authorized) {
    return NextResponse.json(
      { error: authCheck.error },
      { status: authCheck.status },
    );
  }

  const { id } = await request.json();
  const supabase = await createClient();

  try {
    // Delete the tour (concerts will have their tour_id set to null due to ON DELETE SET NULL)
    const { error: deleteError } = await supabase
      .from("tours")
      .delete()
      .eq("id", id);

    if (deleteError) {
      throw deleteError;
    }

    revalidateWebsiteAfterResponse(REVALIDATE.agenda);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete operation error:", error);
    return NextResponse.json(
      { error: "Delete operation failed" },
      { status: 500 },
    );
  }
}
