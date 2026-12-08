// Run with: npx tsx lib/loginErrors.test.ts
//
// What the login page says for the error in its address: a fixed sentence
// per known code (Supabase's sign-in redirects, the site's own callback and
// form), the generic sentence otherwise. Text from the address itself
// (`error_description`) is never what the page shows.
import { ERROR_CODES } from "@repo/domain/consts/errorMessages";
import assert from "node:assert/strict";
import { GENERIC_LOGIN_ERROR, loginErrorMessage } from "./loginErrors";

// No error in the address: nothing to show.
assert.equal(loginErrorMessage(null, null), null);
assert.equal(loginErrorMessage("", ""), null);

// The site's own codes, with the wording the page showed before.
assert.equal(
  loginErrorMessage(ERROR_CODES.UNAUTHORIZED, null),
  "Compte non autorisé",
);
assert.equal(
  loginErrorMessage("auth_callback_error", null),
  "Erreur lors de l'authentification.",
);
assert.equal(
  loginErrorMessage(ERROR_CODES.INVALID_CREDENTIALS, null),
  "Email ou mot de passe erroné",
);
assert.equal(
  loginErrorMessage(ERROR_CODES.PROFILE_NOT_FOUND, null),
  "Profil non trouvé",
);

// Supabase's codes, from the query string or the fragment.
assert.equal(loginErrorMessage("access_denied", null), "L'accès a été refusé.");
assert.equal(
  loginErrorMessage("access_denied", "signup_disabled"),
  "Ce compte n'existe pas dans notre base de données",
);
assert.equal(
  loginErrorMessage(null, "signup_disabled"),
  "Ce compte n'existe pas dans notre base de données",
);

// Unknown codes, and names of built-in object properties: the generic
// sentence.
for (const code of [
  "server_error",
  "Votre compte est suspendu",
  "constructor",
  "toString",
  "__proto__",
  "hasOwnProperty",
]) {
  assert.equal(loginErrorMessage(code, null), GENERIC_LOGIN_ERROR, code);
  assert.equal(loginErrorMessage(null, code), GENERIC_LOGIN_ERROR, code);
}

console.log("loginErrors: ok");
