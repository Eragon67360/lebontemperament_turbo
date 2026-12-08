// Role matrix of the website's sign-in checks (utils/auth.ts): the members'
// API routes ask for a member, a signed-in account with a profile row,
// whatever its role (row-level security decides what it then reads); the
// admin preview of /40-ans asks for an admin or superadmin. Supabase and the request headers are fakes; each
// row is one kind of caller and the whole table is compared at once.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

type Caller = {
  /** The signed-in account; null when signed out. */
  user: { id: string } | null;
  /** Its `profiles` row; null when there is none. */
  profile: { role: unknown } | null;
};

const someone = { id: "11111111-1111-4111-8111-111111111111" };
const CALLERS = {
  anonymous: { user: null, profile: null },
  user: { user: someone, profile: { role: "user" } },
  admin: { user: someone, profile: { role: "admin" } },
  superadmin: { user: someone, profile: { role: "superadmin" } },
  "no role": { user: someone, profile: { role: null } },
  "unknown role": { user: someone, profile: { role: "owner" } },
  "no profile": { user: someone, profile: null },
} satisfies Record<string, Caller>;

// --- Fakes, swapped in for the real modules below ---

const VALID_TOKEN = "valid.access.token";

const state: {
  /** Who the session cookie belongs to. */
  cookie: Caller;
  /** Who the valid bearer token belongs to. */
  bearer: Caller;
  authorization: string | null;
  profileReads: number;
  /** The profile reads fail (a database hiccup). */
  profileError: boolean;
  bearerOptions: unknown;
} = {
  cookie: CALLERS.anonymous,
  bearer: CALLERS.anonymous,
  authorization: null,
  profileReads: 0,
  profileError: false,
  bearerOptions: undefined,
};

/** The few calls the checks make, answered for `caller`. */
function fakeSupabase(caller: () => Caller, acceptsToken: boolean) {
  return {
    auth: {
      getUser: async (token?: string) => {
        const user =
          token === undefined || (acceptsToken && token === VALID_TOKEN)
            ? caller().user
            : null;
        return {
          data: { user },
          error: user ? null : new Error("invalid session"),
        };
      },
    },
    from(table: string) {
      assert.equal(table, "profiles");
      state.profileReads += 1;
      const { user, profile } = caller();
      return {
        select(columns: string) {
          assert.ok(["role", "id"].includes(columns), columns);
          return {
            eq(column: string, id: unknown) {
              assert.equal(column, "id");
              assert.equal(id, user?.id);
              const failed = {
                data: null,
                error: { code: "PGRST000", message: "unavailable" },
              };
              return {
                single: async () =>
                  profile
                    ? { data: profile, error: null }
                    : {
                        data: null,
                        error: { code: "PGRST116", message: "0 rows" },
                      },
                // The member check: the caller's own row, or none.
                maybeSingle: async () => {
                  assert.equal(columns, "id");
                  if (state.profileError) return failed;
                  return profile && user
                    ? { data: { id: user.id }, error: null }
                    : { data: null, error: null };
                },
              };
            },
          };
        },
      };
    },
  };
}

const cookieClient = fakeSupabase(() => state.cookie, false);
const bearerClient = fakeSupabase(() => state.bearer, true);

const fakes = {
  createClient: async () => cookieClient,
  createSupabaseClient: (_url: string, _key: string, options: unknown) => {
    state.bearerOptions = options;
    return bearerClient;
  },
  headers: async () =>
    new Headers(
      state.authorization ? { authorization: state.authorization } : {},
    ),
};
Object.assign(globalThis, { __roleMatrixFakes: fakes });

/** A module whose exports forward to `fakes` (`exported` → `fake`). */
const fakeModule = (exports: Record<string, keyof typeof fakes>) =>
  "data:text/javascript," +
  encodeURIComponent(
    Object.entries(exports)
      .map(
        ([exported, fake]) =>
          `export const ${exported} = (...args) => globalThis.__roleMatrixFakes.${fake}(...args);`,
      )
      .join("\n"),
  );

const AUTH = new URL("./auth.ts", import.meta.url).href;
const FAKE_FILES = new Map([
  [
    new URL("./supabase/server.ts", import.meta.url).href,
    fakeModule({ createClient: "createClient" }),
  ],
]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/headers") {
      return { url: fakeModule({ headers: "headers" }), shortCircuit: true };
    }
    // The bearer client is built in utils/auth.ts itself.
    if (specifier === "@supabase/supabase-js" && context.parentURL === AUTH) {
      return {
        url: fakeModule({ createClient: "createSupabaseClient" }),
        shortCircuit: true,
      };
    }
    const resolved = nextResolve(specifier, context);
    const fakeFile = FAKE_FILES.get(resolved.url);
    return fakeFile ? { url: fakeFile, shortCircuit: true } : resolved;
  },
});

// --- The checks, loaded after the fakes are in place ---

const { requireUser, checkAuthorization, checkAdminAuth } =
  await import("./auth");

// The former name, still used by the Drive routes, is the same function.
assert.equal(checkAuthorization, requireUser);

type Check = Awaited<ReturnType<typeof requireUser>>;
function signedIn(result: Check) {
  if (!result.authorized) return `${result.status} ${result.error}`;
  assert.equal(result.user, someone);
  if (result.supabase === (cookieClient as unknown)) return "200 cookie";
  if (result.supabase === (bearerClient as unknown)) return "200 bearer";
  return "200 unknown client";
}

const matrix: Record<string, Record<string, string>> = {};
for (const [who, caller] of Object.entries(CALLERS)) {
  // The browser: a session cookie, no Authorization header.
  state.cookie = caller;
  state.authorization = null;
  state.profileReads = 0;
  const cookie = signedIn(await requireUser());
  // Signed in: the own profile row is read once, with the caller's client.
  assert.equal(state.profileReads, caller.user ? 1 : 0, "one profile read");

  // The mobile app: a bearer token (an invalid one when signed out).
  state.cookie = CALLERS.anonymous;
  state.bearer = caller;
  state.authorization = `Bearer ${caller.user ? VALID_TOKEN : "not-a-token"}`;
  state.profileReads = 0;
  const bearer = signedIn(await requireUser());
  assert.equal(state.profileReads, caller.user ? 1 : 0, "one profile read");

  state.cookie = caller;
  state.authorization = null;
  const { isAdmin, user } = await checkAdminAuth();
  assert.equal(user, caller.user);

  matrix[who] = {
    cookie,
    bearer,
    checkAdminAuth: isAdmin ? "admin" : "not admin",
  };
}

const member = {
  cookie: "200 cookie",
  bearer: "200 bearer",
  checkAdminAuth: "not admin",
};
const admin = {
  cookie: "200 cookie",
  bearer: "200 bearer",
  checkAdminAuth: "admin",
};

assert.deepEqual(matrix, {
  anonymous: {
    cookie: "401 Non authentifié",
    bearer: "401 Non authentifié",
    checkAdminAuth: "not admin",
  },
  user: member,
  admin,
  superadmin: admin,
  "no role": member,
  "unknown role": member,
  // An account without a profile row is not a member.
  "no profile": {
    cookie: "403 Accès réservé aux membres",
    bearer: "403 Accès réservé aux membres",
    checkAdminAuth: "not admin",
  },
});

// The profile can't be read: refused like no profile, with either client.
state.profileError = true;
state.cookie = CALLERS.user;
state.authorization = null;
assert.equal(signedIn(await requireUser()), "403 Accès réservé aux membres");
state.bearer = CALLERS.user;
state.authorization = `Bearer ${VALID_TOKEN}`;
assert.equal(signedIn(await requireUser()), "403 Accès réservé aux membres");
state.profileError = false;

// A bearer token decides on its own: an invalid one is refused even with a
// valid session cookie, and the client it builds sends that token.
state.cookie = CALLERS.admin;
state.bearer = CALLERS.admin;
state.authorization = "Bearer not-a-token";
assert.equal(signedIn(await requireUser()), "401 Non authentifié");
state.authorization = `Bearer ${VALID_TOKEN}`;
assert.equal(signedIn(await requireUser()), "200 bearer");
assert.deepEqual(state.bearerOptions, {
  global: { headers: { Authorization: `Bearer ${VALID_TOKEN}` } },
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
// Another scheme is not a bearer token: the cookie decides.
state.authorization = `Basic ${VALID_TOKEN}`;
assert.equal(signedIn(await requireUser()), "200 cookie");

console.log("auth.test.ts: role matrix holds");
