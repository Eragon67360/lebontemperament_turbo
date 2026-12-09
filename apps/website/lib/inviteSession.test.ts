// Run with: npx tsx lib/inviteSession.test.ts
//
// The invitation link's session (/auth/create-profile): another account
// signed in in the browser is signed out before the link's session is
// taken, the same account is kept, and the session stays only for a member
// (an account with a profile row), as at sign-in. Supabase is a fake; the
// tokens are made up.
import type { Database } from "@repo/domain/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { accessTokenSubject, adoptInvitationSession } from "./inviteSession";

const INVITED = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

/** A made-up token with these claims (not signed: only `sub` is read). */
function token(claims: Record<string, unknown>) {
  const part = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "none" })}.${part(claims)}.signature`;
}

// The account a token names.
assert.equal(accessTokenSubject(token({ sub: INVITED })), INVITED);
assert.equal(
  accessTokenSubject(token({ sub: INVITED, name: "Prénom NOM ✨" })),
  INVITED,
);
assert.equal(accessTokenSubject(token({ role: "authenticated" })), null);
assert.equal(accessTokenSubject(token({ sub: 42 })), null);
assert.equal(accessTokenSubject("not-a-token"), null);
assert.equal(accessTokenSubject("a.%%%.c"), null);
assert.equal(accessTokenSubject(""), null);

type Fake = {
  /** Who is signed in in the browser before the link is opened. */
  current: string | null;
  /** Who the link's refresh token signs in; null for an expired link. */
  refreshed: string | null;
  /** Whether the refreshed account has a profile row. */
  hasProfile: boolean;
  calls: string[];
};

function fakeClient(fake: Fake) {
  let signedIn = fake.current;
  return {
    client: {
      auth: {
        getSession: async () => ({
          data: {
            session: signedIn ? { user: { id: signedIn } } : null,
          },
          error: null,
        }),
        signOut: async ({ scope }: { scope: string }) => {
          fake.calls.push(`signOut:${scope}:${signedIn}`);
          signedIn = null;
          return { error: null };
        },
        refreshSession: async ({
          refresh_token,
        }: {
          refresh_token: string;
        }) => {
          fake.calls.push(`refresh:${refresh_token}`);
          if (!fake.refreshed) {
            return {
              data: { user: null, session: null },
              error: new Error("Invalid Refresh Token"),
            };
          }
          signedIn = fake.refreshed;
          return {
            data: { user: { id: fake.refreshed, is_anonymous: false } },
            error: null,
          };
        },
      },
      from(table: string) {
        assert.equal(table, "profiles");
        const query = {
          select: () => query,
          eq: () => query,
          maybeSingle: async () => {
            fake.calls.push(`profile:${signedIn}`);
            return {
              data: fake.hasProfile ? { id: signedIn } : null,
              error: null,
            };
          },
        };
        return query;
      },
    } as unknown as SupabaseClient<Database>,
    signedIn: () => signedIn,
  };
}

const link = { accessToken: token({ sub: INVITED }), refreshToken: "refresh" };

// Nobody signed in: the invited member's session is taken and kept.
{
  const fake: Fake = {
    current: null,
    refreshed: INVITED,
    hasProfile: true,
    calls: [],
  };
  const { client, signedIn } = fakeClient(fake);
  assert.equal(await adoptInvitationSession(client, link), "ok");
  assert.equal(signedIn(), INVITED);
  assert.deepEqual(fake.calls, ["refresh:refresh", `profile:${INVITED}`]);
}

// The same member already signed in (link opened twice): kept, no sign-out.
{
  const fake: Fake = {
    current: INVITED,
    refreshed: INVITED,
    hasProfile: true,
    calls: [],
  };
  const { client } = fakeClient(fake);
  assert.equal(await adoptInvitationSession(client, link), "ok");
  assert.ok(!fake.calls.some((c) => c.startsWith("signOut")));
}

// Another account signed in: signed out (this browser only) before the
// link's session is taken.
{
  const fake: Fake = {
    current: OTHER,
    refreshed: INVITED,
    hasProfile: true,
    calls: [],
  };
  const { client, signedIn } = fakeClient(fake);
  assert.equal(await adoptInvitationSession(client, link), "ok");
  assert.equal(signedIn(), INVITED);
  assert.deepEqual(fake.calls, [
    `signOut:local:${OTHER}`,
    "refresh:refresh",
    `profile:${INVITED}`,
  ]);
}

// A link whose token names no account: any current session is signed out.
{
  const fake: Fake = {
    current: OTHER,
    refreshed: INVITED,
    hasProfile: true,
    calls: [],
  };
  const { client } = fakeClient(fake);
  await adoptInvitationSession(client, { ...link, accessToken: "garbled" });
  assert.equal(fake.calls[0], `signOut:local:${OTHER}`);
}

// The link's account has no profile row: signed out again, invalid link.
{
  const fake: Fake = {
    current: null,
    refreshed: INVITED,
    hasProfile: false,
    calls: [],
  };
  const { client, signedIn } = fakeClient(fake);
  assert.equal(await adoptInvitationSession(client, link), "invalid");
  assert.equal(signedIn(), null);
  assert.deepEqual(fake.calls, [
    "refresh:refresh",
    `profile:${INVITED}`,
    `signOut:local:${INVITED}`,
  ]);
}

// An expired or used link: invalid, nothing else changes.
{
  const fake: Fake = {
    current: null,
    refreshed: null,
    hasProfile: true,
    calls: [],
  };
  const { client } = fakeClient(fake);
  assert.equal(await adoptInvitationSession(client, link), "invalid");
  assert.deepEqual(fake.calls, ["refresh:refresh"]);
}

console.log("inviteSession: ok");
