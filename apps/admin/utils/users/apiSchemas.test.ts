// What /api/users (POST, PATCH) and /api/users/email accept (CODE-004): what
// the screens send, and nothing else. Who may create which account or grant
// which role is decided afterwards by utils/access.ts (access.test.ts).
import assert from "node:assert/strict";
import { decideUserCreation } from "../access";
import { parsePatchBody } from "../anniversary/patchSchemas";
import { MAX_INVITATIONS } from "../formSchemas";
import {
  inviteUsersSchema,
  userCreateSchema,
  userEmailPatchSchema,
  userRolePatchSchema,
} from "./apiSchemas";

const USER = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
const PASSWORD = "test".repeat(6);

// --- « Ajouter un membre » ---
const created = {
  email: "member@example.com",
  password: PASSWORD,
  role: "user",
  display_name: "Prénom NOM",
};
assert.deepEqual(parsePatchBody(userCreateSchema, created), {
  ok: true,
  data: created,
});
assert.deepEqual(
  parsePatchBody(userCreateSchema, { ...created, role: "admin" }).ok,
  true,
);
// The schema takes every role: refusing an admin's superadmin is
// decideUserCreation's job, after the parse (a 403, not a 400).
const superadmin = parsePatchBody(userCreateSchema, {
  ...created,
  role: "superadmin",
});
assert.equal(superadmin.ok, true);
if (superadmin.ok) {
  assert.deepEqual(decideUserCreation("admin", superadmin.data.role), {
    allowed: false,
    status: 403,
    error: "Seul un super administrateur peut créer un compte administrateur",
  });
}

// Auth options and profile columns are never taken from the body.
for (const key of [
  "email_confirm",
  "user_metadata",
  "app_metadata",
  "id",
  "voice",
]) {
  assert.deepEqual(
    parsePatchBody(userCreateSchema, { ...created, [key]: true }),
    { ok: false, status: 400, error: `Champs non modifiables : ${key}` },
    key,
  );
}
for (const [field, value] of [
  ["email", "pas-un-email"],
  ["email", ""],
  ["password", ""],
  ["password", 123456],
  ["role", "owner"],
  ["display_name", null],
] as const) {
  assert.deepEqual(
    parsePatchBody(userCreateSchema, { ...created, [field]: value }),
    { ok: false, status: 400, error: `Champs invalides : ${field}` },
    `${field} = ${String(value)}`,
  );
}
assert.deepEqual(
  parsePatchBody(userCreateSchema, { email: "member@example.com" }),
  { ok: false, status: 400, error: "Champs invalides : password, role" },
);

// --- « Changer le rôle » ---
assert.deepEqual(
  parsePatchBody(userRolePatchSchema, { userId: USER, role: "admin" }),
  { ok: true, data: { userId: USER, role: "admin" } },
);
assert.deepEqual(
  parsePatchBody(userRolePatchSchema, {
    userId: USER,
    role: "admin",
    display_name: "x",
  }),
  { ok: false, status: 400, error: "Champs non modifiables : display_name" },
);
assert.deepEqual(
  parsePatchBody(userRolePatchSchema, { userId: "me", role: "admin" }),
  { ok: false, status: 400, error: "Champs invalides : userId" },
);
assert.deepEqual(
  parsePatchBody(userRolePatchSchema, { userId: USER, role: "root" }),
  { ok: false, status: 400, error: "Champs invalides : role" },
);

// --- « Changer l'e-mail » ---
assert.deepEqual(
  parsePatchBody(userEmailPatchSchema, {
    userId: USER,
    email: "new@example.com",
  }),
  { ok: true, data: { userId: USER, email: "new@example.com" } },
);
// Any text passes here: checkNewEmail words the refusal of a bad address.
assert.equal(
  parsePatchBody(userEmailPatchSchema, { userId: USER, email: "" }).ok,
  true,
);
assert.deepEqual(
  parsePatchBody(userEmailPatchSchema, {
    userId: USER,
    email: "new@example.com",
    role: "superadmin",
  }),
  { ok: false, status: 400, error: "Champs non modifiables : role" },
);
assert.deepEqual(
  parsePatchBody(userEmailPatchSchema, { email: "new@example.com" }),
  { ok: false, status: 400, error: "Champs invalides : userId" },
);
assert.deepEqual(parsePatchBody(userEmailPatchSchema, undefined), {
  ok: false,
  status: 400,
  error: "Corps de requête invalide",
});

// --- POST /api/invite-users: the dialog's rows, at most MAX_INVITATIONS ---
{
  const row = (i: number) => ({
    email: `member${i}@example.com`,
    displayName: "Prénom NOM",
  });
  const rows = (count: number) =>
    Array.from({ length: count }, (_, i) => row(i));
  assert.equal(MAX_INVITATIONS, 200);
  assert.deepEqual(parsePatchBody(inviteUsersSchema, { emails: rows(2) }), {
    ok: true,
    data: { emails: rows(2) },
  });
  assert.equal(
    parsePatchBody(inviteUsersSchema, { emails: rows(MAX_INVITATIONS) }).ok,
    true,
  );
  assert.deepEqual(
    parsePatchBody(inviteUsersSchema, { emails: rows(MAX_INVITATIONS + 1) }),
    { ok: false, status: 400, error: "Champs invalides : emails" },
  );
  // A body without the list, or with something else than a list: 400.
  for (const body of [{}, { emails: "member@example.com" }, { emails: null }]) {
    assert.deepEqual(
      parsePatchBody(inviteUsersSchema, body),
      { ok: false, status: 400, error: "Champs invalides : emails" },
      JSON.stringify(body),
    );
  }
  assert.deepEqual(
    parsePatchBody(inviteUsersSchema, {
      emails: [{ email: "pas-un-email", displayName: "Prénom NOM" }],
    }),
    { ok: false, status: 400, error: "Champs invalides : emails.0.email" },
  );
  // The landing page and the sender are the server's.
  assert.deepEqual(
    parsePatchBody(inviteUsersSchema, {
      emails: rows(1),
      redirectTo: "https://example.com/",
    }),
    { ok: false, status: 400, error: "Champs non modifiables : redirectTo" },
  );
  // Extra keys inside a row are dropped, as before.
  assert.deepEqual(
    parsePatchBody(inviteUsersSchema, {
      emails: [{ ...row(1), role: "admin" }],
    }),
    { ok: true, data: { emails: [row(1)] } },
  );
}

console.log("users apiSchemas: all assertions passed");
