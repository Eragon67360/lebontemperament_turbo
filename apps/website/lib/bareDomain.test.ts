// Run with: npx tsx lib/bareDomain.test.ts
//
// The bare domain (lebontemperament.com): every path goes to www with a 308
// carrying Strict-Transport-Security in production, except the app-link
// files under /.well-known/, which it serves itself (Android and iOS refuse
// a redirected file). Done by the proxy, since Next sends next.config.js
// redirects without headers.
import { NextRequest } from "next/server.js";
import assert from "node:assert/strict";
import nextConfig from "../next.config.js";
import { config as proxyConfig } from "../proxy";
import { bareDomainRedirect, HSTS } from "./bareDomain";

/** A request as the server receives it: bind address in the URL, real Host. */
function request(path: string, host: string) {
  return new NextRequest(`https://0.0.0.0:3000${path}`, {
    headers: { host },
  });
}

// Every page, asset and legacy path: 308 to the same path and query on www.
for (const path of [
  "/",
  "/concerts/enchantements",
  "/l/K7MP-4XQ9",
  "/contact?sujet=test",
  "/_next/static/chunks/app.js",
  "/music/BT%20-%20Album/01.mp3",
  "/.well-known",
  "/.well-knownx/file",
]) {
  const answer = bareDomainRedirect(
    request(path, "lebontemperament.com"),
    true,
  );
  assert.ok(answer, path);
  assert.equal(answer.status, 308, path);
  assert.equal(
    answer.headers.get("location"),
    `https://www.lebontemperament.com${path}`,
    path,
  );
  assert.equal(answer.headers.get("strict-transport-security"), HSTS, path);
}

// Host header with a port or in capitals: the same host.
assert.equal(
  bareDomainRedirect(request("/", "LebonTemperament.com:443"), true)?.status,
  308,
);

// Outside production: no HSTS (a local server never pins it).
assert.equal(
  bareDomainRedirect(request("/", "lebontemperament.com"), false)?.headers.get(
    "strict-transport-security",
  ),
  null,
);

// The app-link files, and every other host: not redirected here.
for (const path of [
  "/.well-known/assetlinks.json",
  "/.well-known/apple-app-site-association",
]) {
  assert.equal(
    bareDomainRedirect(request(path, "lebontemperament.com"), true),
    null,
  );
}
for (const host of [
  "www.lebontemperament.com",
  "dev.lebontemperament.com",
  "admin.lebontemperament.com",
  "localhost:3000",
  "lebontemperament.com.example.org",
]) {
  assert.equal(bareDomainRedirect(request("/", host), true), null, host);
}

// The proxy runs on every bare-domain path but /.well-known/*, the paths its
// main matcher leaves out (static files, media redirects) included.
assert.deepEqual(proxyConfig.matcher[1], {
  source: "/((?!\\.well-known/).*)",
  has: [{ type: "host", value: "lebontemperament.com" }],
});

// next.config.js no longer redirects the bare domain (its redirect would
// answer first, without the header), and its HSTS is the same value.
{
  const redirects = await nextConfig.redirects();
  assert.ok(
    redirects.every((rule) => !("has" in rule)),
    "no host-matched redirect in next.config.js",
  );
  const saved = process.env.APP_ENV;
  process.env.APP_ENV = "production";
  try {
    const hsts = (await nextConfig.headers())
      .flatMap((rule) => rule.headers)
      .find((header) => header.key === "Strict-Transport-Security");
    assert.equal(hsts?.value, HSTS);
  } finally {
    if (saved === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = saved;
  }
}

console.log("bareDomain: ok");
