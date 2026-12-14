// Run with `npm test -w website` (tsx, no framework). Fake concerts only.
import assert from "node:assert/strict";
import { homeNextDate } from "./homeNextDate";

// An announced concert: its day in words, then the hour and the place.
assert.deepEqual(
  homeNextDate(
    {
      name: "Concert d'essai",
      date: "2031-06-01",
      time: "17:00:00",
      place: "Église d'essai",
      city: "Saverne",
    },
    null,
  ),
  {
    kind: "concert",
    day: "Dimanche 1er juin 2031",
    name: "Concert d'essai",
    details: "17h00 · Église d'essai, Saverne",
  },
);

// The town is not repeated when the venue already names it; no hour, no dot.
assert.equal(
  (
    homeNextDate(
      {
        name: "Concert d'essai",
        date: "2031-09-20",
        time: null,
        place: "Salle des fêtes de Saverne",
        city: "Saverne",
      },
      null,
    ) as { details: string }
  ).details,
  "Salle des fêtes de Saverne",
);

// The day never moves with the server's time zone: late evening stays the 20.
assert.equal(
  (
    homeNextDate(
      { name: "Concert", date: "2031-09-20", time: "23:30" },
      null,
    ) as {
      day: string;
    }
  ).day,
  "Samedi 20 septembre 2031",
);

// A concert without a name is still announced, as « Concert ».
assert.equal(
  (
    homeNextDate(
      { name: null, date: "2031-09-20", time: "20:00:00", place: "Wangen" },
      null,
    ) as { name: string }
  ).name,
  "Concert",
);

// Nothing announced: the season is being prepared, the last concert reminds.
assert.deepEqual(
  homeNextDate(null, {
    name: "Concert passé",
    date: "2030-09-20",
    city: "Strasbourg",
  }),
  {
    kind: "preparing",
    lastConcert: "Concert passé, le 20 septembre 2030 à Strasbourg",
  },
);
assert.deepEqual(homeNextDate(null, null), {
  kind: "preparing",
  lastConcert: null,
});

// A date that can't be read is no concert at all, never « Invalid Date ».
assert.deepEqual(
  homeNextDate({ name: "Concert", date: "bientôt" }, undefined),
  {
    kind: "preparing",
    lastConcert: null,
  },
);

console.log("homeNextDate: all checks passed");
