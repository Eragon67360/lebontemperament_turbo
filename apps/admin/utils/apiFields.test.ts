// The link rule shared by the admin's request-body schemas: web, mail and
// phone links, paths and empty values pass; any other scheme is refused.
import assert from "node:assert/strict";
import { parsePatchBody, videoPatchSchema } from "./anniversary/patchSchemas";
import { hasAllowedLinkScheme, link } from "./apiFields";
import { concertPatchSchema } from "./concerts/apiSchemas";
import { eventPatchSchema } from "./season/apiSchemas";

const ID = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";

for (const value of [
  "",
  "https://www.example.com/billets",
  "http://example.com",
  "HTTPS://EXAMPLE.COM",
  "//example.com/page",
  "/concerts/noel-2026",
  "concerts/noel-2026",
  "www.example.com/inscription",
  "mailto:member@example.com",
  "tel:+33000000000",
  "https://example.com/a:b",
]) {
  assert.equal(hasAllowedLinkScheme(value), true, `accepted: ${value}`);
  assert.equal(link.safeParse(value).success, true, `link: ${value}`);
}

for (const value of [
  "javascript:void(0)",
  "JavaScript:void(0)",
  " javascript:void(0)",
  "\u0000javascript:void(0)",
  "java\tscript:void(0)",
  "java\nscript:void(0)",
  "data:text/plain,hello",
  "vbscript:msgbox",
  "file:///etc/hosts",
  "ftp://example.com",
]) {
  assert.equal(
    hasAllowedLinkScheme(value),
    false,
    `refused: ${JSON.stringify(value)}`,
  );
  assert.equal(link.safeParse(value).success, false);
}

// The schemas that carry a link refuse the field by name.
assert.deepEqual(
  parsePatchBody(concertPatchSchema, { id: ID, related_link: "data:x" }),
  { ok: false, status: 400, error: "Champs invalides : related_link" },
);
assert.deepEqual(
  parsePatchBody(eventPatchSchema, { id: ID, link: "javascript:void(0)" }),
  { ok: false, status: 400, error: "Champs invalides : link" },
);
assert.deepEqual(
  parsePatchBody(videoPatchSchema, { id: ID, video_url: "vbscript:x" }),
  { ok: false, status: 400, error: "Champs invalides : video_url" },
);
// …and still take null and an address.
assert.equal(
  parsePatchBody(concertPatchSchema, { id: ID, related_link: null }).ok,
  true,
);
assert.equal(
  parsePatchBody(videoPatchSchema, {
    id: ID,
    video_url: "https://www.youtube.com/watch?v=abc",
  }).ok,
  true,
);

console.log("apiFields.test.ts: ok");
