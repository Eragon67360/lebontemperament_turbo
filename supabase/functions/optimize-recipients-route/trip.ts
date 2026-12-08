// Pure helpers of optimize-recipients-route, covered by trip_test.ts.
import type { Position } from "../_shared/position.ts";

export interface TripStop {
  id: string;
  latitude: number;
  longitude: number;
}

/**
 * The OSRM Trip request that orders the stops.
 *
 * The round is a one-way trip (`roundtrip=false`): OSRM only solves those
 * with a fixed start, a fixed end, or both, never with both left free. The
 * start is fixed (`source=first`): the driver's position when the app sent
 * one, else the stop that is first today. The end is left to OSRM
 * (`destination=any`), so no stop is forced to stay last.
 */
export function tripUrl(
  base: string,
  driver: Position | null,
  stops: TripStop[],
): string {
  const points = stops.map((s) => `${s.longitude},${s.latitude}`);
  if (driver) points.unshift(`${driver.lng},${driver.lat}`);
  const params = new URLSearchParams({
    roundtrip: "false",
    source: "first",
    destination: "any",
    overview: "false",
  });
  return `${base}/trip/v1/driving/${points.join(";")}?${params}`;
}

/**
 * The stops in the order of OSRM's trip. `waypoints` come back in the order
 * the coordinates were sent, each with its position in the trip
 * (`waypoint_index`); with a driver position, input 0 is the driver.
 * Throws when the answer is not one trip visiting every point once.
 */
export function orderFromTrip<T extends TripStop>(
  waypoints: unknown,
  stops: T[],
  hasDriver: boolean,
): T[] {
  const offset = hasDriver ? 1 : 0;
  const expected = stops.length + offset;
  if (!Array.isArray(waypoints) || waypoints.length !== expected) {
    throw new Error("OSRM trip: unexpected number of waypoints");
  }
  const byTripPosition: (number | undefined)[] = new Array(expected);
  waypoints.forEach((w, input) => {
    const position = (w as { waypoint_index?: unknown })?.waypoint_index;
    const trip = (w as { trips_index?: unknown })?.trips_index ?? 0;
    if (
      trip !== 0 ||
      typeof position !== "number" ||
      !Number.isInteger(position) ||
      position < 0 ||
      position >= expected ||
      byTripPosition[position] !== undefined
    ) {
      throw new Error("OSRM trip: not a single trip through every point");
    }
    byTripPosition[position] = input;
  });
  if (hasDriver && byTripPosition[0] !== 0) {
    throw new Error("OSRM trip: does not start at the driver's position");
  }
  return byTripPosition
    .map((input) => input as number)
    .filter((input) => input >= offset)
    .map((input) => stops[input - offset]);
}
