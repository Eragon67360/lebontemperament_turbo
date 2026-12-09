import assert from "node:assert/strict";
import { callbackRedirect } from "./redirect";

const answer = callbackRedirect("/membres");
assert.equal(answer.status, 307);
assert.equal(answer.headers.get("location"), "/membres");

const withQuery = callbackRedirect("/auth/login?error=auth_callback_error");
assert.equal(
  withQuery.headers.get("location"),
  "/auth/login?error=auth_callback_error",
);

// Never another host, whatever the caller passes.
assert.throws(() => callbackRedirect("https://0.0.0.0:3000/membres"));
assert.throws(() => callbackRedirect("//evil.example/membres"));

console.log("auth callback redirect: all assertions passed");
