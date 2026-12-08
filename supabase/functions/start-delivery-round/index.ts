import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { requireSuperadmin } from "../_shared/caller-auth.ts";
import { deliveryMessage } from "../_shared/delivery-messages.ts";
import { pushToRecipient } from "../_shared/delivery-push.ts";
import { requireServiceKey } from "../_shared/supabase-keys.ts";
import { readPosition } from "../_shared/position.ts";
import { routeCoordinates, scheduleStops, type Stop } from "./schedule.ts";
import {
  fetchWithTimeout,
  OSRM_TIMEOUT_MS,
} from "../_shared/fetchWithTimeout.ts";

const OSRM_ROUTE_BASE = "https://router.project-osrm.org/route/v1/driving";

interface RecipientRow extends Stop {
  sort_order: number;
  delivered_at: string | null;
}

/** One duration per hop, or null when OSRM gave no usable route. */
async function fetchOSRMLegDurations(
  coordinates: string,
  points: number,
): Promise<number[] | null> {
  if (points < 2) return [];
  const url = `${OSRM_ROUTE_BASE}/${coordinates}?overview=false`;

  try {
    const res = await fetchWithTimeout(OSRM_TIMEOUT_MS, url);
    if (!res.ok) {
      console.warn(`OSRM route answered ${res.status}`);
      return null;
    }
    const data = (await res.json()) as {
      code?: string;
      routes?: Array<{ legs?: Array<{ duration?: number }> }>;
    };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route?.legs) {
      console.warn(`OSRM route answered code ${data.code ?? "none"}`);
      return null;
    }
    const durations = route.legs
      .map((leg) => (typeof leg.duration === "number" ? leg.duration : null))
      .filter((d): d is number => d != null);
    return durations.length === route.legs.length ? durations : null;
  } catch (err) {
    console.warn(
      "OSRM route failed:",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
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
    const { deliveryId, startLat, startLng, sendSms } = body as {
      deliveryId: string;
      startLat?: unknown;
      startLng?: unknown;
      sendSms?: boolean;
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
      .select("id, latitude, longitude, sort_order, delivered_at")
      .eq("delivery_id", deliveryId)
      .order("sort_order");

    if (error) throw error;
    if (!recipients || recipients.length === 0) {
      return new Response(JSON.stringify({ message: "No recipients found." }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Stops still to make: a round restarted half-way is routed from where
    // the driver is now, and delivered stops keep the time they had.
    const pending = recipients.filter(
      (r) =>
        r.delivered_at == null &&
        typeof r.latitude === "number" &&
        typeof r.longitude === "number",
    ) as RecipientRow[];

    const startTime = new Date();
    const legDurations = await fetchOSRMLegDurations(
      routeCoordinates(driver, pending),
      pending.length + (driver ? 1 : 0),
    );
    const schedule = scheduleStops(
      pending,
      legDurations,
      startTime,
      driver !== null,
    );

    // No route (OSRM down, throttled or too slow): the round still starts,
    // but nobody is given a time. `scheduled_at` keeps its previous value and
    // the recipients are told the round has started, without a window.
    if (schedule === null) {
      console.warn(
        `start-delivery-round ${deliveryId}: no route, times not computed for ${pending.length} stops`,
      );
    }

    let scheduleWriteFailures = 0;
    for (const { id, scheduledAt } of schedule ?? []) {
      const { error: writeError } = await supabaseAdmin
        .from("delivery_recipients")
        .update({ scheduled_at: scheduledAt })
        .eq("id", id)
        .eq("delivery_id", deliveryId);
      if (writeError) {
        scheduleWriteFailures++;
        console.error(
          `scheduled_at not saved for recipient ${id}:`,
          writeError.message,
        );
      }
    }

    // « sendSms » now means: tell the recipients, by push to the phones
    // linked in the app (#593). The name stays for installed driver apps.
    let pushSentCount = 0;
    if (sendSms) {
      const times = new Map(
        (schedule ?? []).map((s) => [s.id, new Date(s.scheduledAt)]),
      );
      for (const { id } of pending) {
        const sent = await pushToRecipient(
          supabaseAdmin,
          id,
          deliveryMessage("started", id, times.get(id) ?? null),
        );
        if (sent > 0) pushSentCount++;
      }
    }

    // Always 200 once the round can start: the installed driver app starts
    // tracking only on a 200, and a missing schedule must not block a round.
    return new Response(
      JSON.stringify({
        success: true,
        scheduledCount: (schedule?.length ?? 0) - scheduleWriteFailures,
        // Since #593 the start of the round is a push only; installed driver
        // apps still read this field.
        smsSentCount: 0,
        pushSentCount,
        // false: the route was unavailable, no time was computed or announced.
        scheduleComputed: schedule !== null,
        scheduleWriteFailures,
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Error in start-delivery-round:", err);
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
