// GET /api/users?search=: a contains match on the e-mail or the name, in
// code, with every character taken literally.
import assert from "node:assert/strict";
import { matchesUserSearch } from "./search";

const member = { email: "member@example.com", display_name: "Prénom NOM" };
const noName = { email: "other@example.com", display_name: null };

assert.equal(matchesUserSearch(member, ""), true);
assert.equal(matchesUserSearch(member, "   "), true);
assert.equal(matchesUserSearch(member, "MEMBER@"), true);
assert.equal(matchesUserSearch(member, "nom"), true);
assert.equal(matchesUserSearch(member, " prénom "), true);
assert.equal(matchesUserSearch(member, "absent"), false);
assert.equal(matchesUserSearch(noName, "other"), true);
assert.equal(matchesUserSearch(noName, "nom"), false);
assert.equal(
  matchesUserSearch({ email: null, display_name: null }, "a"),
  false,
);

// Filter syntax and wildcards are plain text.
for (const search of [
  "%",
  "_",
  "*",
  "a,b",
  "x),role.eq.superadmin",
  "email.ilike.*",
  '"',
  "\\",
]) {
  assert.equal(matchesUserSearch(member, search), false, search);
}
assert.equal(
  matchesUserSearch({ email: "a_b@example.com", display_name: null }, "_b"),
  true,
);
assert.equal(
  matchesUserSearch({ email: null, display_name: "100% Chœur" }, "100%"),
  true,
);

console.log("users/search.test.ts: ok");
