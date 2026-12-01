import assert from "node:assert/strict";
import { recoveryTokenHash } from "./passwordRecovery";

// The link the « Reset password » template builds (made-up token).
assert.equal(
  recoveryTokenHash("?token_hash=pkce_0123abcd&type=recovery"),
  "pkce_0123abcd",
);
assert.equal(
  recoveryTokenHash("type=recovery&token_hash=0123abcd"),
  "0123abcd",
  "order and the leading « ? » don't matter",
);

// Anything else is not a recovery link.
assert.equal(recoveryTokenHash(""), null);
assert.equal(recoveryTokenHash("?code=0123abcd"), null, "old-style PKCE link");
assert.equal(recoveryTokenHash("?token_hash=0123abcd"), null, "no type");
assert.equal(
  recoveryTokenHash("?token_hash=0123abcd&type=signup"),
  null,
  "another kind of email",
);
assert.equal(recoveryTokenHash("?token_hash=&type=recovery"), null);
assert.equal(recoveryTokenHash("?token_hash=%20&type=recovery"), null);

console.log("passwordRecovery tests passed");
