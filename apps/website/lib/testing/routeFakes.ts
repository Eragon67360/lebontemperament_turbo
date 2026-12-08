/**
 * Test doubles for the API route tests (run with tsx). Importing this module
 * makes every later import of the mailer, the Supabase clients, the site
 * settings, the feature flags, the sign-in checks (`@/utils/auth`),
 * `server-only` and `next/server` load this module instead, so the
 * real route files run with no e-mail, no database and no request scope
 * (`after` only queues its task). Import it first, then load the routes with
 * `await import(…)`. Never imported by the app. Fake values only.
 */
import { registerHooks } from "node:module";

export { NextRequest, NextResponse } from "next/server.js";

const REPLACED = new Set([
  "server-only",
  "next/server",
  "@/lib/featureFlags",
  "@/lib/mail",
  "@/lib/siteSettings",
  "@/utils/auth",
  "@/utils/supabase/admin",
  "@/utils/supabase/server",
]);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (REPLACED.has(specifier)) {
      return { url: import.meta.url, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

// @/lib/mail
export type SentMail = {
  from?: string;
  to?: string;
  subject?: string;
  html?: string;
};
export const sentMail: SentMail[] = [];
export function createMailer() {
  return {
    from: "site@example.org",
    transporter: {
      sendMail: async (mail: SentMail) => {
        sentMail.push(mail);
        return { messageId: `<${sentMail.length}@example.org>` };
      },
    },
  };
}

// @/lib/siteSettings
export async function getContactEmail() {
  return "contact@example.org";
}

// @/lib/featureFlags: the public flags, the anniversary on by default.
export const featureFlags = { anniversary: true };
export async function getPublicFeatureFlags() {
  return { ...featureFlags };
}

// @/utils/auth: who calls. `member` is what requireUser accepts (an account
// with a profile row); null makes it answer `refusal`. The member's client
// answers their own profile row and the rehearsals, and records each table
// it reads.
export type FakeMember = {
  id: string;
  email?: string;
  displayName: string | null;
};
export const fakeRehearsals = [
  { id: "rehearsal-1", name: "Répétition", date: "2026-12-12" },
];
export const auth = {
  member: null as FakeMember | null,
  refusal: { error: "Non authentifié", status: 401 } as {
    error: string;
    status: 401 | 403;
  },
  isAdmin: false,
  reads: [] as string[],
};
function memberClient(member: FakeMember) {
  return {
    from(table: string) {
      auth.reads.push(table);
      const rows: unknown[] =
        table === "profiles"
          ? [{ id: member.id, display_name: member.displayName }]
          : table === "rehearsals"
            ? fakeRehearsals
            : [];
      const result = { data: rows, error: null };
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        then<T>(resolve: (value: typeof result) => T) {
          return Promise.resolve(result).then(resolve);
        },
      };
      return query;
    },
  };
}
export async function requireUser() {
  const member = auth.member;
  if (!member) return { authorized: false as const, ...auth.refusal };
  return {
    authorized: true as const,
    user: { id: member.id, email: member.email },
    supabase: memberClient(member),
  };
}
export async function checkAdminAuth() {
  return { isAdmin: auth.isAdmin, user: null };
}

// next/server's after(): queued here, run by runAfterTasks().
export const afterTasks: (() => unknown)[] = [];
export function after(task: (() => unknown) | Promise<unknown>) {
  afterTasks.push(typeof task === "function" ? task : () => task);
}
export async function runAfterTasks() {
  for (const task of afterTasks.splice(0)) await task();
}

// @/utils/supabase/admin: rate_limit_allow() as the migration defines it,
// without the clock (a test takes seconds, the windows are minutes), or a
// database that can't answer.
type RpcAnswer = {
  data: unknown;
  error: { code: string; message: string } | null;
};
export const limiter = {
  mode: "count" as "count" | "missing-function" | "unreachable" | "no-key",
  calls: [] as { fn: string; args: Record<string, unknown> }[],
  counted: new Map<string, number>(),
};
export function createAdminClient() {
  if (limiter.mode === "no-key") throw new Error("supabaseKey is required.");
  return {
    from: (table: string) => recordingTable(table, "service-role"),
    rpc(fn: string, args: Record<string, unknown>) {
      limiter.calls.push({ fn, args });
      const answer = Promise.resolve().then((): RpcAnswer => {
        if (limiter.mode === "unreachable") throw new TypeError("fetch failed");
        if (limiter.mode === "missing-function" || fn !== "rate_limit_allow") {
          return {
            data: null,
            error: { code: "PGRST202", message: "Could not find the function" },
          };
        }
        const key = `${args.p_scope}|${args.p_key_hash}`;
        const seen = limiter.counted.get(key) ?? 0;
        if (seen >= Number(args.p_max)) return { data: false, error: null };
        limiter.counted.set(key, seen + 1);
        return { data: true, error: null };
      });
      return { abortSignal: () => answer };
    },
  };
}

// Inserts through either client are recorded, with the client that made
// them. Works for `.insert(row).select("id").single()` and for a plain
// `await .insert(row)`.
export const inserted: {
  table: string;
  row: Record<string, unknown>;
  via: "service-role" | "session";
}[] = [];
function recordingTable(table: string, via: "service-role" | "session") {
  return {
    insert(row: Record<string, unknown>) {
      inserted.push({ table, row, via });
      const done = Promise.resolve({ data: null, error: null });
      const id = row.id ?? "00000000-0000-4000-8000-000000000001";
      return {
        then: done.then.bind(done),
        select: () => ({
          single: async () => ({ data: { id }, error: null }),
        }),
      };
    },
  };
}

// @/utils/supabase/server: the visitor's session.
export async function createClient() {
  return { from: (table: string) => recordingTable(table, "session") };
}

export function resetFakes() {
  featureFlags.anniversary = true;
  auth.member = null;
  auth.refusal = { error: "Non authentifié", status: 401 };
  auth.isAdmin = false;
  auth.reads.length = 0;
  sentMail.length = 0;
  afterTasks.length = 0;
  inserted.length = 0;
  limiter.mode = "count";
  limiter.calls.length = 0;
  limiter.counted.clear();
}
