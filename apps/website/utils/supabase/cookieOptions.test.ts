// Run with: npx tsx utils/supabase/cookieOptions.test.ts
//
// The Supabase session cookies are Secure (HTTPS only) in production: the
// server factories decide from APP_ENV / VERCEL_ENV, the browser client from
// the page's own protocol. The three factories pass these options (read as
// text: importing them needs Next's request scope or a browser).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { browserCookieOptions, serverCookieOptions } from "./cookieOptions";

/** An environment with only these variables. */
const env = (vars: Record<string, string>) =>
  vars as unknown as NodeJS.ProcessEnv;

// Server side: production only, whichever variable says so (APP_ENV wins).
assert.deepEqual(serverCookieOptions(env({ APP_ENV: "production" })), {
  secure: true,
});
assert.deepEqual(serverCookieOptions(env({ VERCEL_ENV: "production" })), {
  secure: true,
});
assert.equal(serverCookieOptions(env({ APP_ENV: "preview" })), undefined);
assert.equal(
  serverCookieOptions(env({ APP_ENV: "preview", VERCEL_ENV: "production" })),
  undefined,
);
assert.equal(serverCookieOptions(env({})), undefined);

// Browser: Secure on an HTTPS page only (a local http server keeps working).
assert.deepEqual(browserCookieOptions("https:"), { secure: true });
assert.equal(browserCookieOptions("http:"), undefined);
assert.equal(browserCookieOptions(undefined), undefined);
assert.equal(browserCookieOptions(), undefined, "no window here");

// Each factory passes its options to @supabase/ssr.
const source = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");
for (const file of ["./server.ts", "./middleware.ts"]) {
  assert.match(source(file), /cookieOptions: serverCookieOptions\(\),/, file);
}
assert.match(source("./client.ts"), /cookieOptions: browserCookieOptions\(\),/);

console.log("cookieOptions: ok");
