import { assertEquals } from "jsr:@std/assert@1.0.19";

import { readPosition } from "./position.ts";

Deno.test("a position is two finite numbers or nothing", () => {
  assertEquals(readPosition(48.5, 7.6), { lat: 48.5, lng: 7.6 });
  assertEquals(readPosition(undefined, undefined), null);
  assertEquals(readPosition(null, null), null);
  assertEquals(readPosition(48.5, undefined), "invalid");
  assertEquals(readPosition("48.5", "7.6"), "invalid");
  assertEquals(readPosition(48.5, Infinity), "invalid");
  assertEquals(readPosition("1;2", 3), "invalid");
});
