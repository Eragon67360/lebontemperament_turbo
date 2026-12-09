// A run never removes most of the future rehearsals on its own.
//
// A rehearsal missing from Google's answer is deleted, and each deletion
// tells the members « Répétition supprimée ». That is right for one event
// removed from the calendar, and wrong when the answer itself is off: the
// calendar id points at another calendar, the calendar was emptied by
// mistake, the service account lost its access to part of it. So when
// Google returns no event at all, or when the run would remove more than
// MASS_DELETE_MIN_ROWS rehearsals and more than MASS_DELETE_SHARE of the
// future synced ones, the deletions are skipped for that run and recorded
// as an error (the run ends « partial », which check-ops-alerts reports).
// `?allow_mass_delete=1` lets one manual run through.

export const MASS_DELETE_MIN_ROWS = 5;
export const MASS_DELETE_SHARE = 0.5;

export interface DeleteGuardInput {
  /** Events Google returned for the window. */
  fetchedEvents: number;
  /** Future synced rehearsals missing from Google's answer (to delete). */
  removedFromCalendar: number;
  /** Future synced rehearsals in the database that have not ended. */
  futureSynced: number;
}

/** null: the deletions go ahead; else why they are skipped for this run. */
export function massDeleteReason(input: DeleteGuardInput): string | null {
  const { fetchedEvents, removedFromCalendar, futureSynced } = input;
  if (removedFromCalendar === 0) return null;
  if (fetchedEvents === 0) {
    return `Google Calendar returned no event: ${removedFromCalendar} of ${futureSynced} future rehearsals not deleted.`;
  }
  if (
    removedFromCalendar > MASS_DELETE_MIN_ROWS &&
    removedFromCalendar > futureSynced * MASS_DELETE_SHARE
  ) {
    return `${removedFromCalendar} of ${futureSynced} future rehearsals are missing from Google Calendar: not deleted.`;
  }
  return null;
}
