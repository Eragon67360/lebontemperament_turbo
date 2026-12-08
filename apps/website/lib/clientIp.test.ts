// Run with: npx tsx lib/clientIp.test.ts
//
// The visitor's IP address for the rate limits: x-real-ip (set by the
// reverse proxy), else the last x-forwarded-for entry (the one the nearest
// proxy appended), never the first (the client writes that one). Fake
// addresses only.
import assert from "node:assert/strict";
import { clientIp } from "./clientIp";

const headers = (init: Record<string, string>) => new Headers(init);

assert.equal(
  clientIp(
    headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }),
  ),
  "203.0.113.7",
);
assert.equal(
  clientIp(headers({ "x-real-ip": " 203.0.113.7 " })),
  "203.0.113.7",
);

// The last entry: a client-written first entry changes nothing.
assert.equal(
  clientIp(headers({ "x-forwarded-for": " 198.51.100.1 , 203.0.113.7" })),
  "203.0.113.7",
);
assert.equal(
  clientIp(headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8, 203.0.113.7" })),
  "203.0.113.7",
);
assert.equal(
  clientIp(headers({ "x-forwarded-for": "203.0.113.7, " })),
  "203.0.113.7",
);
assert.equal(
  clientIp(headers({ "x-real-ip": " ", "x-forwarded-for": "198.51.100.1" })),
  "198.51.100.1",
);

// Neither header (local development).
assert.equal(clientIp(headers({})), null);
assert.equal(clientIp(headers({ "x-forwarded-for": " , " })), null);

console.log("clientIp: ok");
