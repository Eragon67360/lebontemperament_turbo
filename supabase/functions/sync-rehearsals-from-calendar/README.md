# Sync rehearsals from Google Calendar

This Edge Function syncs future Google Calendar events into `public.rehearsals`.

## Modes

- `?mode=cron`: production sync, `timeMin = now`, no upper bound. The pg_cron job runs it at the top of every hour from 07:00 to 22:00 Europe/Paris (migration `20261009160000_rehearsal_sync_hourly.sql`); a run only re-reads the events Google changed since the last one.
- `&silence=1` (any mode): no push notification for this run, e.g. for a one-off backfill.
- `&allow_mass_delete=1` (any mode): lets this run delete rehearsals past the guard below.
- `?mode=test`: 60-day window, real writes, push notifications silenced.
- `?mode=dry-run`: 60-day window, no rehearsal writes, returns a diff plan.

Every invocation must include `x-sync-secret`.

## Mass-delete guard

A rehearsal missing from Google's answer is deleted, with a « Répétition supprimée » push. A run skips those deletions (`delete-guard.ts`) when Google returns no event at all, or when it would remove more than 5 rehearsals and more than half of the future synced ones: the calendar id may point at another calendar, or the calendar was emptied by mistake. Creations and updates still go through; the run ends `partial` with a `delete_guard` error in `rehearsal_sync_logs.errors`, so `check-ops-alerts` reports it. If the removals are intended, run once by hand with `?mode=cron&allow_mass_delete=1` (add `&silence=1` to delete without pushes).

## Required Edge Function secrets

Set these in Supabase Dashboard > Edge Functions > Secrets:

```text
GOOGLE_SERVICE_ACCOUNT_JSON=<minified service-account JSON>
GOOGLE_CALENDAR_ID=<same value as NEXT_PUBLIC_GOOGLE_CALENDAR_ID>
OPENAI_API_KEY=<OpenAI API key>
SYNC_CRON_SECRET=<openssl rand -hex 32>
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase.

## Google service account setup

1. In Google Cloud Console, enable Google Calendar API.
2. Create a service account named `lbt-calendar-sync`.
3. Create and download a JSON key.
4. Open the Google Calendar settings for the calendar referenced by `NEXT_PUBLIC_GOOGLE_CALENDAR_ID`.
5. Share the calendar with the service account email.
6. Grant `See all event details`.

The function uses the readonly scope:

```text
https://www.googleapis.com/auth/calendar.readonly
```

## Vault secrets for pg_cron

Run once in the Supabase SQL editor:

```sql
select vault.create_secret('https://YOUR_PROJECT.supabase.co', 'project_url');
select vault.create_secret('YOUR_ANON_KEY', 'anon_key');
select vault.create_secret('<SAME SYNC_CRON_SECRET>', 'sync_cron_secret');
```

## Manual dry run

```bash
curl -X POST "$SUPABASE_URL/functions/v1/sync-rehearsals-from-calendar?mode=dry-run" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "x-sync-secret: $SYNC_CRON_SECRET"
```

## Deploy

```bash
npx supabase@3 functions deploy sync-rehearsals-from-calendar --remote=fsklunxplbbtzgurwqmc
```

## All-day rehearsals

Google Calendar all-day events (`start.date`, no `dateTime`) cannot provide hours directly.
After the LLM confirms `is_rehearsal`, known patterns get fixed default times in
`rehearsal-times.ts`:

| Pattern (summary) | Hours (Europe/Paris) |
| ----------------- | -------------------- |
| `Dimanche BT`     | 09:30 – 16:00        |

Add new rules in `ALL_DAY_REHEARSAL_RULES` inside `rehearsal-times.ts`.
All-day events classified as rehearsals but without a matching rule are skipped
with `phase: "times"` in sync logs.

## Address and room

The event's `location` is the source. Each synced rehearsal gets:

- `place`: the short name members read (« Salle des fêtes, Nordheim »);
- `address`: the complete postal address the app's « Itinéraire » opens (null = it searches `place`);
- `room`: the room inside the building (« Salle 12 »), shown with the rehearsal and **never** sent to the maps app.

How they are settled (`place-rules.ts`, after the AI answered):

1. A numbered room (« salle 12 », « Salle n° 104 », « salle B12 ») found in the location, description or summary moves to `room` and is removed from `place` and `address`. A named venue (« Salle des fêtes », « Salle Sainte-Cécile ») is not a room.
2. **Known places** (`KNOWN_PLACES`, also listed in the AI prompt from the same table) override `place` and `address` when the event mentions the village and the AI found the group: Nordheim + Femmes, Wangen + Choeur complet (salle des fêtes), Wangen + Hommes (Freihof), and the Conservatoire de Strasbourg. Add a place by adding a row. A « Dimanche BT » whose `location` is empty is always at the Wangen salle des fêtes (`emptyLocationSummary`); one with another named place or a full address keeps it. An extra rehearsal with no place stays « À confirmer » for the admins to fill in.
3. Groups (`applyGroupRules`): a « Dimanche BT » is always « Choeur complet »; a « Répétition extra » the AI could only call « Tous » becomes « Choeur complet » (a title naming another group keeps the AI's answer).
4. A `location` that already holds a number (street number or postal code: « Reinacker, 67440 Reutenbourg ») is a complete address typed by an admin: it is never overridden, neither in the database nor in Google, even if the AI picked a known place from its prompt. Only the rules (`matchKnownPlace`), never the AI's answer, decide what is written back to Google.
5. Elsewhere the AI may fill `address` only for a well-known public venue; it must leave it empty rather than invent a number.

What admins should write in Google Agenda: in `location`, the village or, better, the complete address (`1 place Dauphine, 67000 Strasbourg`); the room goes in the same field after it (`Conservatoire de Strasbourg, salle 12`) or in the description.

### Writing the known places back into Google Calendar

Off by default. When on, the sync also writes the place it settled on into the event's `location`, so the calendar says what the app says and the next run does not rewrite it:

- only for a **known place** (`KNOWN_PLACES`): the complete address, then the room (`Conservatoire de Strasbourg, 1 place Dauphine, 67000 Strasbourg, Salle 12`). A « Dimanche BT » with no location gets the Wangen salle des fêtes; a village alone (`Nordheim`, `Wangen`) becomes the full address of the place for that group;
- never an admin's own full address, an unknown place, or an extra rehearsal with no place (those stay empty or « À confirmer » for the admins);
- only for events the run re-reads (new or changed in Google, or after `3-backfill-future-rehearsals.sql`); the write itself changes the event's `updated`, so the next run re-reads it once, finds the same result and changes nothing (the address written back is recognised as that known place);
- `sendUpdates=none`: Google tells nobody. A failed write is recorded as a `writeback` error (the run is « partial ») and is not retried until the event is re-read.

Switches:

| What                                       | How                                                                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan only (nothing written, nothing saved) | `?mode=dry-run&writeback=plan`: re-reads every future event (no 60-day limit) and returns `writebacks: [{event_id, date, summary, from, to}]` |
| One real try                               | `?mode=cron&writeback_event=<google event id>`: re-reads that event even if unchanged and writes only its location (never notifies members)   |
| Scheduled runs                             | secret `CALENDAR_WRITEBACK=1` on the function                                                                                                 |

Needs, once, outside the code: the calendar shared with the service account (`client_email` of `GOOGLE_SERVICE_ACCOUNT_JSON`) with « Make changes to events » instead of « See all event details ». The code then asks Google for the `calendar.events` scope for the write only; reads keep using `calendar.readonly`. Never run it from staging or a test against the real calendar: Google is shared.

### Admin-panel edits reach Google (phase 2)

Decided 2026-10-09: an admin who edits a synced rehearsal in the admin panel sees the change in Google Calendar at the **next sync** (within the hour, 07:00 to 22:00 Paris), not at save time. Needs `CALENDAR_WRITEBACK=1` (or `?writeback=plan` to preview) and the migration `20261009150000_rehearsal_calendar_synced_at.sql` applied **before** the function is deployed (the function selects the new columns).

- The migration adds `rehearsals.calendar_synced_at`: when the sync last wrote or confirmed the row. The table's trigger sets `updated_at = now()` on every update, so a row whose `updated_at` is later than `calendar_synced_at` was edited by hand (`editedByHand`).
- The edit wins only while Google has not changed since: if the event's `updated` is not later than the row's `updated_at` (`adminEditIsNewest`), the run keeps the database values and writes `locationFromRow` (address, or place, then room) into the event's `location`. If someone edited the event in Google afterwards, the calendar is the newer word and the normal calendar → database sync applies.
- After the write the run calls `rehearsals_mark_calendar_synced` (quiet: no push) with the event's new `updated`, so the next run does not take our own write for an edit made in Google.
- Only place, address and room travel to Google; name, group and hours stay edited in Google Calendar. A row holding only « À confirmer » writes nothing.
- The admin form of release 2.0.140 changes the place and leaves the address, so a stale address is never written (`locationFromRow`): a known place gets its own address; an address that is another known place's gives the place alone; a street Google already says, for a place that does not name it, writes nothing (the edit stays pending and is logged `ambiguous_address`); a street Google does not say yet is taken as typed with the place.
- A known place typed in the admin (« Freihof, Wangen ») gets its complete address in Google and, silently, in the database (`addressToFill`, through `rehearsals_sync_write`), because the 2.0.140 form has no address field.
- A failed write is a `writeback` error (run « partial »); the edit stays pending and is tried again at the next run.

### Rolling it out

Order: 1) apply the migration `20261009130000_rehearsal_address_room.sql`, 2) deploy the function, 3) run `3-backfill-future-rehearsals.sql`: it sets `google_updated_at = null` on the future synced rehearsals (the sync skips events whose `updated` did not change) and calls the function once with `?mode=cron&silence=1`, so the rows that gain a more precise place (« Nordheim » → « Salle des fêtes, Nordheim ») do not each send « Répétition modifiée ». Without `silence=1` the next hourly run would notify everyone once per changed rehearsal. The migration alone makes the sync quiet only when name, place, date, hours and group are unchanged (an address or room change).
