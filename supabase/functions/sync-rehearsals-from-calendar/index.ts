import {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.120.0";

import { chunk, mapSettledWithConcurrency } from "./concurrency.ts";
import {
  addDays,
  getParisToday,
  isAllDayEvent,
  rehearsalHasEnded,
} from "./datetime.ts";
import { massDeleteReason } from "./delete-guard.ts";
import { fetchCalendarEvents, patchEventLocations } from "./google-calendar.ts";
import { extractRehearsalFields } from "./llm-extract.ts";
import {
  addressToFill,
  adminEditIsNewest,
  locationFromRow,
  sameLocation,
} from "./admin-edits.ts";
import { calendarLocation } from "./place-rules.ts";
import {
  resolveRehearsalTimes,
  type ResolvedRehearsalTimes,
} from "./rehearsal-times.ts";
import type {
  GoogleCalendarEvent,
  RehearsalRow,
  RehearsalUpsert,
  SyncMode,
  SyncStats,
} from "./types.ts";
import { safeEqual } from "../_shared/caller-auth.ts";
import { requireServiceKey } from "../_shared/supabase-keys.ts";

const EXTRACT_CONCURRENCY = 4;
const WRITE_BATCH_SIZE = 20;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-sync-secret",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function log(event: string, data: Record<string, unknown> = {}): void {
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      source: "sync",
      event,
      ...data,
    }),
  );
}

function startISO(event: GoogleCalendarEvent): string {
  return event.start?.dateTime ?? event.start?.date ?? "";
}

function getMode(req: Request): SyncMode {
  const raw = new URL(req.url).searchParams.get("mode") ?? "cron";
  if (raw === "cron" || raw === "test" || raw === "dry-run") return raw;
  throw new Error(`Unsupported mode: ${raw}`);
}

/** `?silence=1`: no push at all, for a one-off backfill (needs the secret). */
function wantsSilence(req: Request): boolean {
  return new URL(req.url).searchParams.get("silence") === "1";
}

/** `?allow_mass_delete=1`: one manual run past delete-guard.ts (needs the secret). */
function wantsMassDelete(req: Request): boolean {
  return new URL(req.url).searchParams.get("allow_mass_delete") === "1";
}

/**
 * Writing the known places back into Google Calendar:
 * - off by default;
 * - `CALENDAR_WRITEBACK=1` turns it on for the scheduled runs;
 * - `?mode=dry-run&writeback=plan` re-reads every event and only lists what
 *   would be written (nothing is written, in Google or in the database);
 * - `?writeback_event=<google event id>` writes that one event (re-read even if
 *   unchanged) whatever the setting, for the first real try.
 */
type Writeback =
  | { kind: "off" }
  | { kind: "plan" }
  | { kind: "all" }
  | { kind: "event"; eventId: string };

function getWriteback(req: Request, mode: SyncMode): Writeback {
  const params = new URL(req.url).searchParams;
  if (params.get("writeback") === "plan") {
    if (mode !== "dry-run") {
      throw new Error("writeback=plan only works with mode=dry-run.");
    }
    return { kind: "plan" };
  }
  const eventId = params.get("writeback_event");
  if (eventId) {
    if (mode !== "cron") {
      throw new Error("writeback_event only works with mode=cron.");
    }
    return { kind: "event", eventId };
  }
  if (mode === "cron" && Deno.env.get("CALENDAR_WRITEBACK") === "1") {
    return { kind: "all" };
  }
  return { kind: "off" };
}

interface PlannedWriteback {
  event_id: string;
  date: string;
  summary: string;
  from: string;
  to: string;
  /** « calendar_rule »: a known place; « admin_edit »: an edit made in the admin panel. */
  source: "calendar_rule" | "admin_edit";
}

/** A rehearsal edited in the admin panel since the sync last wrote it. */
interface AdminEditPush {
  event: GoogleCalendarEvent;
  row: RehearsalRow;
  /** null: the row does not name one place reliably, nothing is written. */
  location: string | null;
  needsPatch: boolean;
}

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function hasGoogleUpdate(
  existing: RehearsalRow | undefined,
  event: GoogleCalendarEvent,
): boolean {
  if (!existing?.google_updated_at) return true;
  return (
    new Date(event.updated).getTime() >
    new Date(existing.google_updated_at).getTime()
  );
}

async function insertSyncLog(
  supabase: SupabaseClient,
  mode: SyncMode,
): Promise<string | null> {
  if (mode === "dry-run") return null;

  const { data, error } = await supabase
    .from("rehearsal_sync_logs")
    .insert({ mode, status: "running" })
    .select("id")
    .single();

  if (error) {
    console.error(JSON.stringify({ phase: "log", message: error.message }));
    return null;
  }

  return data?.id ?? null;
}

async function finalizeSyncLog(
  supabase: SupabaseClient,
  logId: string | null,
  stats: SyncStats,
  status: "success" | "partial" | "failed",
): Promise<void> {
  if (!logId) return;

  const { error } = await supabase
    .from("rehearsal_sync_logs")
    .update({
      finished_at: new Date().toISOString(),
      status,
      events_fetched: stats.fetched,
      created: stats.created,
      updated: stats.updated,
      deleted: stats.deleted,
      skipped: stats.skipped,
      errors: stats.errors,
    })
    .eq("id", logId);

  if (error) {
    console.error(JSON.stringify({ phase: "log", message: error.message }));
  }
}

async function hasSuccessfulRealRun(
  supabase: SupabaseClient,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("rehearsal_sync_logs")
    .select("id")
    .eq("status", "success")
    .neq("mode", "dry-run")
    .limit(1);

  if (error) {
    console.error(JSON.stringify({ phase: "log", message: error.message }));
    return true;
  }

  return Boolean(data?.length);
}

function responsePayload(
  mode: SyncMode,
  executed: boolean,
  stats: SyncStats,
  syncLogId: string | null,
  sample: RehearsalUpsert[],
  plan?: { upserts: number; deletes: number },
  writebacks?: PlannedWriteback[],
) {
  return {
    mode,
    executed,
    counts: {
      fetched: stats.fetched,
      created: stats.created,
      updated: stats.updated,
      deleted: stats.deleted,
      skipped: stats.skipped,
      errors_count: stats.errors.length,
    },
    errors: stats.errors,
    sample: mode === "cron" ? undefined : sample.slice(0, 3),
    plan,
    writebacks,
    sync_log_id: syncLogId,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST" && req.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method Not Allowed" }, 405);
  }

  let mode: SyncMode = "cron";
  let logId: string | null = null;
  let supabase: SupabaseClient | null = null;
  const stats: SyncStats = {
    fetched: 0,
    created: 0,
    updated: 0,
    deleted: 0,
    skipped: 0,
    errors: [],
  };

  // The caller first: nothing is read from the request, and nothing about
  // the configuration is said, before the secret matches.
  const syncSecret = Deno.env.get("SYNC_CRON_SECRET");
  if (!syncSecret) {
    console.error("SYNC_CRON_SECRET is not set");
    return jsonResponse({ ok: false, error: "Server misconfigured" }, 500);
  }
  if (!safeEqual(req.headers.get("x-sync-secret") ?? "", syncSecret)) {
    log("unauthorized");
    return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
  }

  try {
    mode = getMode(req);
    const writeback = getWriteback(req, mode);
    log("request_received", {
      mode,
      method: req.method,
      writeback: writeback.kind,
    });

    supabase = createClient(requireEnv("SUPABASE_URL"), requireServiceKey());

    const serviceAccountJson = requireEnv("GOOGLE_SERVICE_ACCOUNT_JSON");
    const calendarId = requireEnv("GOOGLE_CALENDAR_ID");
    const openAiKey = requireEnv("OPENAI_API_KEY");
    log("env_loaded", { mode });

    logId = await insertSyncLog(supabase, mode);
    log("sync_log_created", { mode, sync_log_id: logId });

    const now = new Date();
    const timeMin = now.toISOString();
    // The write-back plan previews the real run, which has no limit: every
    // future event. Other test runs stay on the next 60 days.
    const timeMaxDate =
      (mode === "test" || mode === "dry-run") && writeback.kind !== "plan"
        ? addDays(now, 60)
        : undefined;
    const timeMax = timeMaxDate?.toISOString();
    const parisToday = getParisToday(now);
    const parisTimeMax = timeMaxDate ? getParisToday(timeMaxDate) : undefined;
    log("window", { timeMin, timeMax, parisToday, parisTimeMax });

    const googleEvents = await fetchCalendarEvents({
      calendarId,
      serviceAccountJson,
      timeMin,
      timeMax,
    });
    stats.fetched = googleEvents.length;
    log("events_fetched", {
      count: googleEvents.length,
      events: googleEvents.map((event) => ({
        id: event.id,
        summary: event.summary ?? "",
        start: startISO(event),
        all_day: isAllDayEvent(event.start),
        status: event.status ?? "confirmed",
      })),
    });

    const googleEventIds = new Set(googleEvents.map((event) => event.id));

    let syncedQuery = supabase
      .from("rehearsals")
      .select(
        "id, name, place, address, room, date, start_time, end_time, group_type, event_id, google_updated_at, updated_at, calendar_synced_at",
      )
      .not("event_id", "is", null)
      .gte("date", parisToday);

    if (parisTimeMax) {
      syncedQuery = syncedQuery.lte("date", parisTimeMax);
    }

    const { data: syncedRows, error: syncedRowsError } = await syncedQuery;
    if (syncedRowsError) throw syncedRowsError;

    const dbSynced = (syncedRows ?? []) as RehearsalRow[];
    const dbByEventId = new Map(
      dbSynced
        .filter((row) => row.event_id)
        .map((row) => [row.event_id as string, row]),
    );
    log("db_synced_loaded", { count: dbSynced.length });

    const upserts: RehearsalUpsert[] = [];
    const plannedWritebacks: PlannedWriteback[] = [];
    const adminEdits: AdminEditPush[] = [];
    let skippedAdminEdit = 0;
    const reclassifiedDeleteIds: string[] = [];
    let skippedCancelled = 0;
    let skippedUnchanged = 0;
    let skippedNonRehearsal = 0;
    let skippedAllDayNoRule = 0;

    type EventOutcome =
      | { kind: "cancelled" }
      | { kind: "unchanged" }
      | { kind: "non_rehearsal"; classifiedName: string; existingId?: string }
      | { kind: "all_day_no_rule" }
      | { kind: "admin_edit"; row: RehearsalRow; location: string | null }
      | {
          kind: "upsert";
          upsert: RehearsalUpsert;
          times: ResolvedRehearsalTimes;
          existing: boolean;
          /** The location to write into the Google event, if it differs. */
          writeLocation: string | null;
        };

    // Cheap checks stay sequential; only events needing the LLM go in the pool.
    const processEvent = async (
      event: GoogleCalendarEvent,
    ): Promise<EventOutcome> => {
      if (event.status === "cancelled") return { kind: "cancelled" };

      const existing = dbByEventId.get(event.id);
      // Edited in the admin panel and not newer in Google: the edit goes to
      // the calendar, the calendar does not overwrite it.
      if (
        existing &&
        (writeback.kind === "all" || writeback.kind === "plan") &&
        adminEditIsNewest(existing, event)
      ) {
        return {
          kind: "admin_edit",
          row: existing,
          location: locationFromRow(existing, event.location ?? ""),
        };
      }
      const forced =
        writeback.kind === "plan" ||
        (writeback.kind === "event" && writeback.eventId === event.id);
      if (!forced && !hasGoogleUpdate(existing, event)) {
        return { kind: "unchanged" };
      }

      const extracted = await extractRehearsalFields(openAiKey, event);

      if (!extracted.is_rehearsal) {
        return {
          kind: "non_rehearsal",
          classifiedName: extracted.name,
          existingId: existing?.id,
        };
      }

      const times = resolveRehearsalTimes(event);
      if (!times) return { kind: "all_day_no_rule" };

      return {
        kind: "upsert",
        times,
        existing: Boolean(existing),
        writeLocation:
          writeback.kind === "off" ? null : calendarLocation(event, extracted),
        upsert: {
          date: times.date,
          start_time: times.start_time,
          end_time: times.end_time,
          name: extracted.name,
          place: extracted.place,
          address: extracted.address || null,
          room: extracted.room || null,
          group_type: extracted.group_type,
          event_id: event.id,
          google_updated_at: event.updated,
        },
      };
    };

    const settled = await mapSettledWithConcurrency(
      googleEvents,
      EXTRACT_CONCURRENCY,
      processEvent,
    );

    googleEvents.forEach((event, index) => {
      const result = settled[index];

      if (result.status === "rejected") {
        const message =
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason);
        stats.errors.push({
          event_id: event.id,
          phase: "extract",
          message: `« ${event.summary ?? "sans titre"} » (${startISO(event).slice(0, 10)}): ${message}`,
        });
        log("event_error", { event_id: event.id, phase: "extract", message });
        return;
      }

      const outcome = result.value;
      switch (outcome.kind) {
        case "cancelled":
          stats.skipped++;
          skippedCancelled++;
          log("event_skipped", { event_id: event.id, reason: "cancelled" });
          break;
        case "unchanged":
          stats.skipped++;
          skippedUnchanged++;
          log("event_skipped", { event_id: event.id, reason: "unchanged" });
          break;
        case "non_rehearsal":
          stats.skipped++;
          skippedNonRehearsal++;
          // A previously synced rehearsal that is now a concert/other must be removed.
          if (outcome.existingId) {
            reclassifiedDeleteIds.push(outcome.existingId);
          }
          log("event_skipped", {
            event_id: event.id,
            reason: "not_a_rehearsal",
            removes_existing: Boolean(outcome.existingId),
          });
          break;
        case "admin_edit": {
          stats.skipped++;
          skippedAdminEdit++;
          const needsPatch =
            outcome.location !== null &&
            outcome.location !== "" &&
            !sameLocation(outcome.location, event.location ?? "");
          adminEdits.push({
            event,
            row: outcome.row,
            location: outcome.location,
            needsPatch,
          });
          if (needsPatch) {
            plannedWritebacks.push({
              event_id: event.id,
              date: outcome.row.date,
              summary: event.summary ?? "",
              from: event.location ?? "",
              to: outcome.location ?? "",
              source: "admin_edit",
            });
          }
          log("event_skipped", {
            event_id: event.id,
            reason: "edited_in_admin",
            writes_location: needsPatch,
            ambiguous_address: outcome.location === null,
          });
          break;
        }
        case "all_day_no_rule":
          stats.skipped++;
          skippedAllDayNoRule++;
          stats.errors.push({
            event_id: event.id,
            phase: "times",
            message:
              "All-day rehearsal without a matching time rule (expected e.g. Dimanche BT).",
          });
          log("event_skipped", {
            event_id: event.id,
            reason: "all_day_no_time_rule",
            all_day: isAllDayEvent(event.start),
          });
          break;
        case "upsert":
          upserts.push(outcome.upsert);
          if (outcome.writeLocation) {
            plannedWritebacks.push({
              event_id: event.id,
              date: outcome.times.date,
              summary: event.summary ?? "",
              from: event.location ?? "",
              to: outcome.writeLocation,
              source: "calendar_rule",
            });
          }
          log("event_queued", {
            event_id: event.id,
            group_type: outcome.upsert.group_type,
            date: outcome.times.date,
            start_time: outcome.times.start_time,
            end_time: outcome.times.end_time,
            all_day: outcome.times.all_day,
            time_rule: outcome.times.rule_id,
            operation: outcome.existing ? "update" : "create",
          });
          break;
      }
    });

    // Google only returns events that have not ended yet (timeMin = now),
    // while the database rows start at today's date. A rehearsal that ended
    // earlier today is therefore missing from Google's answer without having
    // been removed: it stays, and nobody gets « Répétition supprimée ».
    const missingFromCalendar = dbSynced.filter(
      (row) => row.event_id && !googleEventIds.has(row.event_id),
    );
    const missingNotEndedIds = missingFromCalendar
      .filter((row) => !rehearsalHasEnded(row, now))
      .map((row) => row.id);
    const keptEnded = missingFromCalendar.length - missingNotEndedIds.length;

    // An answer from Google that would remove most of the future rehearsals
    // is not trusted (delete-guard.ts): those deletions wait for a look.
    const guardReason = wantsMassDelete(req)
      ? null
      : massDeleteReason({
          fetchedEvents: googleEvents.length,
          removedFromCalendar: missingNotEndedIds.length,
          futureSynced: dbSynced.filter((row) => !rehearsalHasEnded(row, now))
            .length,
        });
    if (guardReason) {
      stats.errors.push({ phase: "delete_guard", message: guardReason });
      log("deletes_skipped", {
        mode,
        reason: guardReason,
        not_deleted: missingNotEndedIds.length,
      });
    }
    const removedFromCalendarIds = guardReason ? [] : missingNotEndedIds;

    const deleteIds = [
      ...new Set([...removedFromCalendarIds, ...reclassifiedDeleteIds]),
    ];

    log("plan_computed", {
      upserts: upserts.length,
      deletes: deleteIds.length,
      deletes_removed_from_calendar: removedFromCalendarIds.length,
      deletes_reclassified_non_rehearsal: reclassifiedDeleteIds.length,
      deletes_skipped_by_guard: guardReason ? missingNotEndedIds.length : 0,
      kept_ended_today: keptEnded,
      skipped_total: stats.skipped,
      skipped_cancelled: skippedCancelled,
      skipped_unchanged: skippedUnchanged,
      skipped_non_rehearsal: skippedNonRehearsal,
      skipped_all_day_no_rule: skippedAllDayNoRule,
      skipped_edited_in_admin: skippedAdminEdit,
      errors: stats.errors.length,
    });

    if (mode === "dry-run") {
      const status = stats.errors.length > 0 ? "partial" : "success";
      console.log(
        JSON.stringify({
          phase: "dry-run",
          status,
          fetched: stats.fetched,
          upserts: upserts.length,
          deletes: deleteIds.length,
          errors: stats.errors.length,
        }),
      );

      return jsonResponse(
        responsePayload(
          mode,
          false,
          stats,
          null,
          upserts,
          { upserts: upserts.length, deletes: deleteIds.length },
          writeback.kind === "plan" ? plannedWritebacks : undefined,
        ),
      );
    }

    const hasSuccessfulRun = await hasSuccessfulRealRun(supabase);
    // A one-event write-back try is manual: it never notifies members.
    const silencePush =
      mode === "test" ||
      !hasSuccessfulRun ||
      wantsSilence(req) ||
      writeback.kind === "event";
    log("write_start", {
      mode,
      upserts: upserts.length,
      deletes: deleteIds.length,
      silence_push: silencePush,
    });

    // Upserts go in batches of WRITE_BATCH_SIZE; deletes ride with the first
    // call. A failed batch is recorded and the others still run.
    const upsertBatches = chunk(upserts, WRITE_BATCH_SIZE);
    const writeCalls = upsertBatches.length > 0 ? upsertBatches : [[]];
    let writeFailures = 0;

    for (const [index, batch] of writeCalls.entries()) {
      const { data: writeResult, error: writeError } = await supabase.rpc(
        "rehearsals_sync_write",
        {
          p_upserts: batch,
          p_delete_ids: index === 0 ? deleteIds : [],
          p_silence_push: silencePush,
        },
      );

      if (writeError) {
        writeFailures++;
        stats.errors.push({
          phase: "write",
          message: `Batch ${index + 1}/${writeCalls.length}: ${writeError.message}`,
        });
        log("write_failed", {
          mode,
          batch: index + 1,
          batches: writeCalls.length,
          message: writeError.message,
        });
        continue;
      }

      const counts = (writeResult ?? {}) as {
        created?: number;
        updated?: number;
        deleted?: number;
      };
      stats.created += counts.created ?? 0;
      stats.updated += counts.updated ?? 0;
      stats.deleted += counts.deleted ?? 0;
    }

    if (writeFailures > 0) {
      await finalizeSyncLog(
        supabase,
        logId,
        stats,
        writeFailures === writeCalls.length ? "failed" : "partial",
      );
      return jsonResponse(
        responsePayload(mode, true, stats, logId, upserts),
        500,
      );
    }

    // The database already holds the settled place; now the calendar says the
    // same. A failure here is recorded and does not undo anything.
    const writebackDone: PlannedWriteback[] = [];
    if (writeback.kind === "all" || writeback.kind === "event") {
      const wanted = plannedWritebacks.filter(
        (item) =>
          writeback.kind === "all" || item.event_id === writeback.eventId,
      );
      const results = await patchEventLocations({
        calendarId,
        serviceAccountJson,
        patches: wanted.map((item) => ({
          eventId: item.event_id,
          location: item.to,
        })),
      });
      const updatedByEvent = new Map<string, string | undefined>();
      results.forEach((result, index) => {
        if (result.ok) {
          writebackDone.push(wanted[index]);
          updatedByEvent.set(result.eventId, result.updated);
        } else {
          stats.errors.push({
            event_id: result.eventId,
            phase: "writeback",
            message: result.message ?? "Google refused the location update.",
          });
        }
      });
      log("writeback_done", {
        asked: wanted.length,
        written: writebackDone.length,
      });

      // Admin edits are confirmed once Google has them (or already had them):
      // stamp the rows so the same edit is not written again, and keep the
      // event's new `updated` so our own write is not read back as a change.
      if (writeback.kind === "all" && adminEdits.length > 0) {
        const marks = adminEdits
          .filter(
            (edit) =>
              edit.location !== null &&
              (!edit.needsPatch || updatedByEvent.has(edit.event.id)),
          )
          .map((edit) => ({
            event_id: edit.event.id,
            google_updated_at: updatedByEvent.get(edit.event.id) ?? null,
          }));
        // A known place typed in the admin has no address in the database
        // (the 2.0.140 form lacks the field): fill it, silently, so
        // « Itinéraire » opens the real address. The same call stamps the row.
        const fills: RehearsalUpsert[] = [];
        for (const edit of adminEdits) {
          const filled = marks.some((mark) => mark.event_id === edit.event.id)
            ? addressToFill(edit.row)
            : null;
          if (!filled) continue;
          fills.push({
            name: edit.row.name,
            place: edit.row.place,
            address: filled,
            room: edit.row.room ?? null,
            date: edit.row.date,
            start_time: edit.row.start_time,
            end_time: edit.row.end_time,
            group_type: edit.row.group_type,
            event_id: edit.event.id,
            google_updated_at:
              updatedByEvent.get(edit.event.id) ??
              edit.row.google_updated_at ??
              edit.event.updated,
          });
        }
        if (fills.length > 0) {
          const { error: fillError } = await supabase.rpc(
            "rehearsals_sync_write",
            { p_upserts: fills, p_delete_ids: [], p_silence_push: true },
          );
          if (fillError) {
            stats.errors.push({
              phase: "write",
              message: `Filling known addresses: ${fillError.message}`,
            });
            log("fill_failed", { message: fillError.message });
          }
        }
        const { error: markError } = await supabase.rpc(
          "rehearsals_mark_calendar_synced",
          { p_marks: marks },
        );
        if (markError) {
          stats.errors.push({
            phase: "write",
            message: `Marking admin edits as synced: ${markError.message}`,
          });
          log("mark_failed", { message: markError.message });
        }
      }
    }

    const finalStatus = stats.errors.length > 0 ? "partial" : "success";
    await finalizeSyncLog(supabase, logId, stats, finalStatus);

    console.log(
      JSON.stringify({
        phase: "complete",
        mode,
        status: finalStatus,
        fetched: stats.fetched,
        created: stats.created,
        updated: stats.updated,
        deleted: stats.deleted,
        skipped: stats.skipped,
        errors: stats.errors.length,
        silencePush,
      }),
    );

    return jsonResponse(
      responsePayload(
        mode,
        true,
        stats,
        logId,
        upserts,
        undefined,
        writeback.kind === "off" ? undefined : writebackDone,
      ),
    );
  } catch (error) {
    stats.errors.push({
      phase: "google",
      message: error instanceof Error ? error.message : String(error),
    });
    log("fatal", {
      mode,
      message: error instanceof Error ? error.message : String(error),
    });

    if (supabase) {
      await finalizeSyncLog(supabase, logId, stats, "failed");
    }

    return jsonResponse(responsePayload(mode, false, stats, logId, []), 500);
  }
});
