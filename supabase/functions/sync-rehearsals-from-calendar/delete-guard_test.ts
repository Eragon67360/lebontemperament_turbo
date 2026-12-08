import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1.0.19";

import { massDeleteReason } from "./delete-guard.ts";

Deno.test("an empty answer from Google deletes nothing", () => {
  const reason = massDeleteReason({
    fetchedEvents: 0,
    removedFromCalendar: 40,
    futureSynced: 40,
  });
  assertStringIncludes(reason ?? "", "returned no event");
  // Even for one rehearsal: an empty calendar is never a normal answer
  // while rehearsals are still planned.
  assertStringIncludes(
    massDeleteReason({
      fetchedEvents: 0,
      removedFromCalendar: 1,
      futureSynced: 1,
    }) ?? "",
    "returned no event",
  );
});

Deno.test(
  "an empty calendar with nothing to delete is fine (end of season)",
  () => {
    assertEquals(
      massDeleteReason({
        fetchedEvents: 0,
        removedFromCalendar: 0,
        futureSynced: 0,
      }),
      null,
    );
  },
);

Deno.test("most of the future rehearsals missing: nothing is deleted", () => {
  assertStringIncludes(
    massDeleteReason({
      fetchedEvents: 3,
      removedFromCalendar: 30,
      futureSynced: 40,
    }) ?? "",
    "30 of 40",
  );
  assertStringIncludes(
    massDeleteReason({
      fetchedEvents: 4,
      removedFromCalendar: 6,
      futureSynced: 10,
    }) ?? "",
    "6 of 10",
  );
});

Deno.test("ordinary removals go ahead", () => {
  // One event removed from a full calendar.
  assertEquals(
    massDeleteReason({
      fetchedEvents: 39,
      removedFromCalendar: 1,
      futureSynced: 40,
    }),
    null,
  );
  // Many, but a small share (a cancelled week-end).
  assertEquals(
    massDeleteReason({
      fetchedEvents: 30,
      removedFromCalendar: 10,
      futureSynced: 40,
    }),
    null,
  );
  // A large share, but few rows (the last weeks of a season).
  assertEquals(
    massDeleteReason({
      fetchedEvents: 1,
      removedFromCalendar: 5,
      futureSynced: 6,
    }),
    null,
  );
  // Exactly half is not « more than half ».
  assertEquals(
    massDeleteReason({
      fetchedEvents: 20,
      removedFromCalendar: 20,
      futureSynced: 40,
    }),
    null,
  );
});
