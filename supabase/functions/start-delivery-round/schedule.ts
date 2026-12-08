// Pure helpers of start-delivery-round, covered by schedule_test.ts.

export interface Stop {
  id: string;
  latitude: number;
  longitude: number;
}

export interface Position {
  lat: number;
  lng: number;
}

/** A position sent by the app: two finite numbers, or nothing. */
export function readPosition(
  lat: unknown,
  lng: unknown,
): Position | null | "invalid" {
  if (lat == null && lng == null) return null;
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return "invalid";
  }
  return { lat, lng };
}

/** The driver's position (when known) then the stops, as OSRM `lng,lat` pairs. */
export function routeCoordinates(
  driver: Position | null,
  stops: Stop[],
): string {
  const points = stops.map((s) => `${s.longitude},${s.latitude}`);
  if (driver) points.unshift(`${driver.lng},${driver.lat}`);
  return points.join(";");
}

/**
 * The time each stop is expected, from the route's leg durations (seconds).
 * With a driver position, leg 0 is driver → first stop; without one, the
 * first stop is « now » and leg 0 is first → second stop.
 *
 * Returns null when the durations are unknown (the routing service failed
 * or answered something else than one leg per hop): no time is better than
 * a made-up one, the callers then leave `scheduled_at` alone.
 */
export function scheduleStops(
  stops: Stop[],
  legDurations: number[] | null,
  start: Date,
  hasDriver: boolean,
): { id: string; scheduledAt: string }[] | null {
  if (stops.length === 0) return [];
  const expectedLegs = hasDriver ? stops.length : stops.length - 1;
  if (
    legDurations === null ||
    legDurations.length !== expectedLegs ||
    legDurations.some((d) => !Number.isFinite(d) || d < 0)
  ) {
    return null;
  }

  let elapsed = 0;
  return stops.map((stop, i) => {
    const leg = hasDriver ? i : i - 1;
    if (leg >= 0) elapsed += legDurations[leg];
    return {
      id: stop.id,
      scheduledAt: new Date(start.getTime() + elapsed * 1000).toISOString(),
    };
  });
}
