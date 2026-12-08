import { assertEquals, assertThrows } from "jsr:@std/assert@1.0.19";

import { orderFromTrip, tripUrl, type TripStop } from "./trip.ts";

const BASE = "https://osrm.example.com";
const stops: TripStop[] = [
  { id: "a", latitude: 48.58, longitude: 7.75 },
  { id: "b", latitude: 48.6, longitude: 7.7 },
  { id: "c", latitude: 48.55, longitude: 7.8 },
];
const driver = { lat: 48.5, lng: 7.6 };

/** OSRM never solves a one-way trip with both ends left free. */
function assertSupported(url: string) {
  const params = new URL(url).searchParams;
  const fixedStart = params.get("source") === "first";
  const fixedEnd = params.get("destination") === "last";
  assertEquals(
    params.get("roundtrip") !== "false" || fixedStart || fixedEnd,
    true,
  );
}

Deno.test("with a driver position: starts there, no stop pinned last", () => {
  const url = tripUrl(BASE, driver, stops);
  assertEquals(
    url,
    `${BASE}/trip/v1/driving/7.6,48.5;7.75,48.58;7.7,48.6;7.8,48.55?roundtrip=false&source=first&destination=any&overview=false`,
  );
  assertSupported(url);
});

Deno.test(
  "without a driver position: a request OSRM accepts, from the first stop",
  () => {
    const url = tripUrl(BASE, null, stops);
    assertEquals(
      url,
      `${BASE}/trip/v1/driving/7.75,48.58;7.7,48.6;7.8,48.55?roundtrip=false&source=first&destination=any&overview=false`,
    );
    assertSupported(url);
    assertEquals(new URL(url).searchParams.get("destination"), "any");
  },
);

Deno.test("stops follow the trip order, the driver is left out", () => {
  // Input order: driver, a, b, c. Trip: driver, c, a, b.
  const waypoints = [
    { waypoint_index: 0, trips_index: 0 },
    { waypoint_index: 2, trips_index: 0 },
    { waypoint_index: 3, trips_index: 0 },
    { waypoint_index: 1, trips_index: 0 },
  ];
  assertEquals(
    orderFromTrip(waypoints, stops, true).map((s) => s.id),
    ["c", "a", "b"],
  );
});

Deno.test("without a driver every waypoint is a stop", () => {
  const waypoints = [
    { waypoint_index: 0 },
    { waypoint_index: 2 },
    { waypoint_index: 1 },
  ];
  assertEquals(
    orderFromTrip(waypoints, stops, false).map((s) => s.id),
    ["a", "c", "b"],
  );
});

Deno.test(
  "an answer that is not one trip through every point is refused",
  () => {
    assertThrows(() => orderFromTrip(undefined, stops, false));
    assertThrows(() => orderFromTrip([{ waypoint_index: 0 }], stops, false));
    // The same position twice.
    assertThrows(() =>
      orderFromTrip(
        [{ waypoint_index: 0 }, { waypoint_index: 1 }, { waypoint_index: 1 }],
        stops,
        false,
      ),
    );
    // Two separate trips (points that cannot be joined by road).
    assertThrows(() =>
      orderFromTrip(
        [
          { waypoint_index: 0, trips_index: 0 },
          { waypoint_index: 1, trips_index: 0 },
          { waypoint_index: 0, trips_index: 1 },
        ],
        stops,
        false,
      ),
    );
    // A trip that does not start where the driver is.
    assertThrows(() =>
      orderFromTrip(
        [
          { waypoint_index: 1 },
          { waypoint_index: 0 },
          { waypoint_index: 2 },
          { waypoint_index: 3 },
        ],
        stops,
        true,
      ),
    );
  },
);
