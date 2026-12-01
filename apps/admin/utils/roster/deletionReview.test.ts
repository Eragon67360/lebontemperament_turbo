import type { AbsentMember } from "@repo/domain/roster/types";
import assert from "node:assert/strict";
import {
  RECENT_SIGN_IN_DAYS,
  isAdminAccount,
  isSecondAddress,
  reviewDeletion,
  secondAddressNote,
  selectAllIds,
  signedInRecently,
} from "./deletionReview";

// Everyone here is fictional.
const NOW = new Date("2026-10-11T12:00:00Z");
const daysAgo = (days: number) =>
  new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

const account = (
  id: string,
  displayName: string,
  extra: Partial<AbsentMember> = {},
): AbsentMember => ({
  profileId: id,
  email: `${id}@example.com`,
  displayName,
  role: "user",
  status: "approuvé",
  lastSignInAt: null,
  ...extra,
});

// Recent means within the window, inclusive; never signed in is not recent.
assert.equal(
  signedInRecently(account("a", "A", { lastSignInAt: daysAgo(3) }), NOW),
  true,
);
assert.equal(
  signedInRecently(
    account("a", "A", { lastSignInAt: daysAgo(RECENT_SIGN_IN_DAYS) }),
    NOW,
  ),
  true,
);
assert.equal(
  signedInRecently(
    account("a", "A", { lastSignInAt: daysAgo(RECENT_SIGN_IN_DAYS + 1) }),
    NOW,
  ),
  false,
);
assert.equal(signedInRecently(account("a", "A"), NOW), false);
assert.equal(
  signedInRecently(account("a", "A", { lastSignInAt: "nope" }), NOW),
  false,
);

assert.equal(isAdminAccount(account("a", "A", { role: "admin" })), true);
assert.equal(isAdminAccount(account("a", "A", { role: "superadmin" })), true);
assert.equal(isAdminAccount(account("a", "A")), false);
// Every kind of role (a profile without one arrives here as "user").
assert.deepEqual(
  Object.fromEntries(
    ["user", "admin", "superadmin", "owner", "Admin", " admin", ""].map(
      (role) => [role, isAdminAccount({ role })],
    ),
  ),
  {
    user: false,
    admin: true,
    superadmin: true,
    owner: false,
    Admin: false,
    " admin": false,
    "": false,
  },
);

const review = reviewDeletion(
  [
    account("old", "Zoé ANCIENNE", { lastSignInAt: daysAgo(400) }),
    account("never", "Alice JAMAIS", { status: "en attente" }),
    account("recent", "Bob RÉCENT", { lastSignInAt: daysAgo(10) }),
    account("boss", "Chloé ADMIN", {
      role: "admin",
      lastSignInAt: daysAgo(500),
    }),
  ],
  NOW,
);
assert.deepEqual(
  review.accounts.map((a) => a.profileId),
  ["boss", "recent", "never", "old"],
  "administrators, then recent sign-ins, then the rest by name",
);
assert.deepEqual(
  review.admins.map((a) => a.profileId),
  ["boss"],
);
assert.deepEqual(
  review.recent.map((a) => a.profileId),
  ["recent"],
);
assert.deepEqual(review.secondAddresses, []);
assert.equal(review.neverSignedIn, 1);

// A name still on the roster under another address: a member's second
// account. It comes right after the administrators, before recent sign-ins,
// even when it was used recently too.
const onRoster = { name: "Anne LEGRAND", email: "anne@example.org" };
assert.equal(isSecondAddress(account("a", "A")), false);
assert.equal(
  isSecondAddress(account("a", "A", { sameNameOnRoster: onRoster })),
  true,
);
assert.equal(
  secondAddressNote(onRoster),
  "Le tableau contient « Anne LEGRAND » avec l’adresse anne@example.org : sans doute un deuxième compte de cette personne.",
);
assert.equal(
  secondAddressNote({ name: "Anne LEGRAND", email: "" }),
  "Le tableau contient « Anne LEGRAND » sans adresse : sans doute un deuxième compte de cette personne.",
);
{
  const twice = reviewDeletion(
    [
      account("recent", "Bob RÉCENT", { lastSignInAt: daysAgo(10) }),
      account("second", "Anne LEGRAND", {
        lastSignInAt: daysAgo(1),
        sameNameOnRoster: onRoster,
      }),
      account("boss", "Chloé ADMIN", { role: "admin" }),
    ],
    NOW,
  );
  assert.deepEqual(
    twice.accounts.map((a) => a.profileId),
    ["boss", "second", "recent"],
  );
  assert.deepEqual(
    twice.secondAddresses.map((a) => a.profileId),
    ["second"],
  );
  assert.deepEqual(
    twice.recent.map((a) => a.profileId),
    ["second", "recent"],
  );
}

// « Tout sélectionner »: never one's own account, never a name still on the
// roster, at most `max`, in the list's order.
assert.deepEqual(
  selectAllIds(
    [
      account("me", "Moi MÊME"),
      account("a", "A"),
      account("second", "Anne LEGRAND", { sameNameOnRoster: onRoster }),
      account("b", "B"),
      account("c", "C"),
    ],
    "me",
    2,
  ),
  ["a", "b"],
);
assert.deepEqual(
  selectAllIds(
    [account("second", "Anne LEGRAND", { sameNameOnRoster: onRoster })],
    "me",
    50,
  ),
  [],
  "nothing to tick in bulk when every account is a name on the roster",
);

const empty = reviewDeletion([], NOW);
assert.deepEqual(empty, {
  accounts: [],
  admins: [],
  secondAddresses: [],
  recent: [],
  neverSignedIn: 0,
});
