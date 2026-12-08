import assert from "node:assert/strict";
import { EMAIL_PATTERN, isValidEmail, MAX_EMAIL_LENGTH } from "./email";

for (const valid of [
  "marie.dupont@example.com",
  "a@b.co",
  "prenom+tag@sub.example.co.uk",
  "o'neil@example.fr",
  "x@xn--e1afmkfd.xn--p1ai",
]) {
  assert.equal(isValidEmail(valid), true, valid);
}

for (const invalid of [
  "",
  "marie.dupont@example",
  "marie dupont@example.com",
  "@example.com",
  "marie@",
  "marie@@example.com",
  "marie@example..com",
  "marie@.example.com",
  "marie@example.com.",
  "marie@exa mple.com",
  " marie@example.com",
  `${"a".repeat(MAX_EMAIL_LENGTH)}@example.com`,
  42,
  null,
  undefined,
  { email: "marie@example.com" },
]) {
  assert.equal(isValidEmail(invalid), false, String(invalid));
}

// Long hostile inputs are rejected quickly (the old pattern took quadratic time).
for (const hostile of [
  `a@${".".repeat(50_000)}`,
  `a@${"a.".repeat(25_000)}`,
  `a@${"a".repeat(50_000)}`,
  `${"a".repeat(50_000)}@`,
]) {
  const started = performance.now();
  EMAIL_PATTERN.test(hostile);
  const elapsed = performance.now() - started;
  assert.ok(elapsed < 50, `pattern took ${elapsed.toFixed(1)} ms`);
}

console.log("email tests passed");
