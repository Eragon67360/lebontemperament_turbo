/**
 * What the home page's « prochain rendez-vous » band says: the next concert
 * when one is announced, otherwise that the season is being prepared, with
 * the last concert as a reminder. Built on the server (app/page.tsx) so the
 * cached HTML and the browser show the same words.
 */

export type HomeConcert = {
  /** The programme's name; a concert without one is just « Concert ». */
  name?: string | null;
  /** The concert's day, YYYY-MM-DD (a Paris calendar day). */
  date: string;
  /** HH:MM or HH:MM:SS. */
  time?: string | null;
  place?: string | null;
  city?: string | null;
};

export type HomeNextDate =
  | {
      kind: "concert";
      /** « Dimanche 20 septembre 2026 » */
      day: string;
      name: string;
      /** « 17h00 · Église Saint-Paul, Strasbourg », or part of it. */
      details: string;
    }
  | {
      kind: "preparing";
      /** « En(chant)tements, le 20 septembre 2026 à Strasbourg », if any. */
      lastConcert: string | null;
    };

// A concert's day has no time zone: read and written as UTC, so the server's
// own zone never moves it.
const DAY_WITH_WEEKDAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const DAY = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parseDay(date: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return null;
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// « 1 mars » reads « 1er mars » in French.
const first = (text: string) => text.replace(/(^|\s)1 /, "$11er ");

const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** « 17h00 » from « 17:00:00 »; nothing from an empty or odd value. */
function hour(time?: string | null): string | null {
  const match = time?.match(/^(\d{1,2}):(\d{2})/);
  return match ? `${Number(match[1])}h${match[2]}` : null;
}

/** The venue, then the town unless the venue already names it. */
function where(concert: HomeConcert): string | null {
  const place = concert.place?.trim() || null;
  const city = concert.city?.trim() || null;
  if (place && city && !place.toLowerCase().includes(city.toLowerCase())) {
    return `${place}, ${city}`;
  }
  return place ?? city;
}

const nameOf = (concert: HomeConcert) => concert.name?.trim() || "Concert";

export function homeNextDate(
  next: HomeConcert | null | undefined,
  last: HomeConcert | null | undefined,
): HomeNextDate {
  const nextDay = next ? parseDay(next.date) : null;
  if (next && nextDay) {
    return {
      kind: "concert",
      day: capitalized(first(DAY_WITH_WEEKDAY.format(nextDay))),
      name: nameOf(next),
      details: [hour(next.time), where(next)].filter(Boolean).join(" · "),
    };
  }

  const lastDay = last ? parseDay(last.date) : null;
  if (!last || !lastDay) return { kind: "preparing", lastConcert: null };
  const town = last.city?.trim() || last.place?.trim();
  return {
    kind: "preparing",
    lastConcert: `${nameOf(last)}, le ${first(DAY.format(lastDay))}${
      town ? ` à ${town}` : ""
    }`,
  };
}
