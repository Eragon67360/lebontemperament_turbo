import { assertEquals } from "jsr:@std/assert@1.0.19";

import {
  readPosition,
  routeCoordinates,
  scheduleStops,
  type Stop,
} from "./schedule.ts";

const start = new Date("2026-12-12T08:00:00.000Z");
const stops: Stop[] = [
  { id: "a", latitude: 48.58, longitude: 7.75 },
  { id: "b", latitude: 48.6, longitude: 7.7 },
  { id: "c", latitude: 48.55, longitude: 7.8 },
];

Deno.test("with a driver position, each stop adds its leg", () => {
  assertEquals(scheduleStops(stops, [600, 300, 900], start, true), [
    { id: "a", scheduledAt: "2026-12-12T08:10:00.000Z" },
    { id: "b", scheduledAt: "2026-12-12T08:15:00.000Z" },
    { id: "c", scheduledAt: "2026-12-12T08:30:00.000Z" },
  ]);
});

Deno.test("without a driver position, the first stop is now", () => {
  assertEquals(scheduleStops(stops, [300, 900], start, false), [
    { id: "a", scheduledAt: "2026-12-12T08:00:00.000Z" },
    { id: "b", scheduledAt: "2026-12-12T08:05:00.000Z" },
    { id: "c", scheduledAt: "2026-12-12T08:20:00.000Z" },
  ]);
  assertEquals(scheduleStops([stops[0]], [], start, false), [
    { id: "a", scheduledAt: "2026-12-12T08:00:00.000Z" },
  ]);
});

Deno.test("no route, no times: never « now » for every stop", () => {
  assertEquals(scheduleStops(stops, null, start, true), null);
  assertEquals(scheduleStops(stops, null, start, false), null);
});

Deno.test("a route with the wrong number of legs gives no times", () => {
  assertEquals(scheduleStops(stops, [600, 300], start, true), null);
  assertEquals(scheduleStops(stops, [600, 300, 900], start, false), null);
  assertEquals(scheduleStops(stops, [600, NaN, 900], start, true), null);
  assertEquals(scheduleStops(stops, [600, -1, 900], start, true), null);
});

Deno.test("no stop, nothing to schedule", () => {
  assertEquals(scheduleStops([], null, start, true), []);
});

Deno.test("route coordinates are lng,lat, driver first", () => {
  assertEquals(
    routeCoordinates({ lat: 48.5, lng: 7.6 }, stops.slice(0, 2)),
    "7.6,48.5;7.75,48.58;7.7,48.6",
  );
  assertEquals(
    routeCoordinates(null, stops.slice(0, 2)),
    "7.75,48.58;7.7,48.6",
  );
});

Deno.test("a position is two finite numbers or nothing", () => {
  assertEquals(readPosition(48.5, 7.6), { lat: 48.5, lng: 7.6 });
  assertEquals(readPosition(undefined, undefined), null);
  assertEquals(readPosition(null, null), null);
  assertEquals(readPosition(48.5, undefined), "invalid");
  assertEquals(readPosition("48.5", "7.6"), "invalid");
  assertEquals(readPosition(48.5, Infinity), "invalid");
  assertEquals(readPosition("1;2", 3), "invalid");
});
