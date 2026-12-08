// The scheduled routes' caller check: the configured secret, as a bearer
// token, and nothing else; no secret configured means no caller.
import assert from "node:assert/strict";
import { hasCronSecret } from "./cronSecret";

const SECRET = "test".repeat(8);

assert.equal(hasCronSecret(`Bearer ${SECRET}`, SECRET), true);

// No secret configured: refused, whatever the request carries.
for (const secret of [undefined, ""]) {
  assert.equal(hasCronSecret(null, secret), false);
  assert.equal(hasCronSecret("", secret), false);
  assert.equal(hasCronSecret("Bearer ", secret), false);
  assert.equal(hasCronSecret("Bearer undefined", secret), false);
}

// A wrong or malformed header: refused.
for (const header of [
  null,
  undefined,
  "",
  SECRET,
  `bearer ${SECRET}`,
  `Bearer ${SECRET} `,
  `Bearer ${SECRET.slice(1)}x`,
  `Bearer ${SECRET}${SECRET}`,
  "Bearer ",
]) {
  assert.equal(hasCronSecret(header, SECRET), false, String(header));
}

console.log("cronSecret.test.ts: ok");
