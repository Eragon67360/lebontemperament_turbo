import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { requireSuperadmin } from "../_shared/caller-auth.ts";
import { readPosition } from "../_shared/position.ts";
import { requireServiceKey } from "../_shared/supabase-keys.ts";
import { orderFromTrip, tripUrl } from "./trip.ts";
import {
  fetchWithTimeout,
  OSRM_TIMEOUT_MS,
} from "../_shared/fetchWithTimeout.ts";

const OSRM_BASE = "https://router.project-osrm.org";

function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

type RecipientWithCoords = {
  id: string;
  latitude: number;
  longitude: number;
  sort_order: number;
};

function nearestNeighborOrder(
  withCoords: RecipientWithCoords[],
  start: { lat: number; lng: number },
): RecipientWithCoords[] {
  const ordered: RecipientWithCoords[] = [];
  const remaining = [...withCoords];
  let current = start;

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = haversineDistance(
      current.lat,
      current.lng,
      remaining[0].latitude,
      remaining[0].longitude,
    );

    for (let i = 1; i < remaining.length; i++) {
      const d = haversineDistance(
        current.lat,
        current.lng,
        remaining[i].latitude,
        remaining[i].longitude,
      );
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    const next = remaining.splice(nearestIdx, 1)[0];
    ordered.push(next);
    current = { lat: next.latitude, lng: next.longitude };
  }

  return ordered;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      requireServiceKey(),
    );

    // Only the delivery driver (a superadmin) runs delivery rounds.
    const caller = await requireSuperadmin(req, supabaseAdmin);
    if (caller instanceof Response) return caller;

    const body = await req.json();
    const { deliveryId, startLat, startLng } = body as {
      deliveryId: string;
      startLat?: unknown;
      startLng?: unknown;
    };

    if (!deliveryId) {
      return new Response(JSON.stringify({ error: "Missing deliveryId" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const driver = readPosition(startLat, startLng);
    if (driver === "invalid") {
      return new Response(JSON.stringify({ error: "Invalid start position" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { data: recipients, error } = await supabaseAdmin
      .from("delivery_recipients")
      .select("id, latitude, longitude, sort_order")
      .eq("delivery_id", deliveryId)
      .order("sort_order");

    if (error) throw error;
    if (!recipients || recipients.length === 0) {
      return new Response(JSON.stringify({ message: "No recipients found." }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const withCoords = recipients.filter(
      (r) =>
        r.latitude != null &&
        r.longitude != null &&
        typeof r.latitude === "number" &&
        typeof r.longitude === "number",
    ) as RecipientWithCoords[];

    const withoutCoords = recipients.filter(
      (r) => r.latitude == null || r.longitude == null,
    );

    if (withCoords.length === 0) {
      return new Response(
        JSON.stringify({
          error:
            "Aucun destinataire n'a d'adresse avec coordonnées. Ajoutez des adresses pour optimiser l'itinéraire.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // Build final order: optimized first, then those without coords
    let ordered: RecipientWithCoords[];
    let optimizationMethod: "osrm" | "nearest_neighbor" = "nearest_neighbor";

    try {
      // One point: nothing to order, and nothing OSRM could route.
      if (withCoords.length + (driver ? 1 : 0) < 2) {
        throw new Error("a single point");
      }
      const osrmRes = await fetchWithTimeout(
        OSRM_TIMEOUT_MS,
        tripUrl(OSRM_BASE, driver, withCoords),
      );

      if (!osrmRes.ok) {
        throw new Error(`OSRM returned ${osrmRes.status}`);
      }

      const osrmJson = await osrmRes.json();
      if (osrmJson.code !== "Ok") {
        throw new Error(osrmJson.message || "OSRM request failed");
      }

      ordered = orderFromTrip(osrmJson.waypoints, withCoords, driver !== null);
      optimizationMethod = "osrm";
    } catch (osrmErr) {
      console.warn(
        "OSRM Trip not used, falling back to nearest-neighbor:",
        osrmErr instanceof Error ? osrmErr.message : osrmErr,
      );
      const start = driver ?? {
        lat: withCoords[0].latitude,
        lng: withCoords[0].longitude,
      };
      ordered = nearestNeighborOrder(withCoords, start);
    }

    const orderedIds = ordered.map((r) => r.id);
    const withoutCoordsIds = withoutCoords.map((r) => r.id);
    const finalOrder = [...orderedIds, ...withoutCoordsIds];

    let failedWrites = 0;
    for (let i = 0; i < finalOrder.length; i++) {
      const { error: writeError } = await supabaseAdmin
        .from("delivery_recipients")
        .update({ sort_order: i })
        .eq("id", finalOrder[i])
        .eq("delivery_id", deliveryId);
      if (writeError) {
        failedWrites++;
        console.error(
          `sort_order not saved for recipient ${finalOrder[i]}:`,
          writeError.message,
        );
      }
    }
    if (failedWrites > 0) {
      throw new Error(`${failedWrites} sort_order writes failed`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        optimizedCount: ordered.length,
        totalCount: finalOrder.length,
        optimizationMethod,
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Error in optimize-recipients-route:", err);
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
});
