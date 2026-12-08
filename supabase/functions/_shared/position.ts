// The driver's position as the app sends it with a delivery round.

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
