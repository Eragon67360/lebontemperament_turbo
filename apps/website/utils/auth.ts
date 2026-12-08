import { isAccountUser } from "@/lib/memberSession";
import type { Database } from "@repo/domain/database.types";
import { parseBearerToken } from "@repo/domain/utils/bearer";
import { isAdminRole } from "@repo/domain/utils/roles";
import {
  createClient as createSupabaseClient,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";
import { headers } from "next/headers";
import { createClient } from "./supabase/server";

export type AuthorizationResult =
  | {
      authorized: true;
      user: User;
      /**
       * Client acting as the caller (cookie session or bearer token), so
       * row-level security applies to their queries.
       */
      supabase: SupabaseClient<Database>;
    }
  | { authorized: false; error: string; status: 401 | 403 };

const UNAUTHENTICATED = {
  authorized: false,
  error: "Non authentifié",
  status: 401,
} as const;

const NOT_A_MEMBER = {
  authorized: false,
  error: "Accès réservé aux membres",
  status: 403,
} as const;

/**
 * Whether `userId` has a `profiles` row, read with the caller's own client:
 * row-level security lets every signed-in account read its own row
 * ("Users can view own profile"), the same read as `keepMemberSession`. A
 * failed read counts as no row.
 */
async function hasMemberProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (error) console.error("[auth] Profile check failed:", error.code);
  return !error && !!data;
}

/** Supabase client that sends the caller's access token on every request. */
function createBearerClient(token: string) {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}

/**
 * Authenticates the caller of a route handler: a member, that is an account
 * with a `profiles` row, whatever its role. The mobile app sends
 * `Authorization: Bearer <Supabase access token>`; browsers send the session
 * cookie. A bearer token, when present, decides on its own (an invalid one is
 * refused rather than falling back to cookies). An anonymous sign-in is
 * refused like no session at all (401); an account without a profile row
 * gets 403, as the sign-in paths sign such an account out
 * (lib/memberSession.ts).
 */
export async function requireUser(): Promise<AuthorizationResult> {
  const token = parseBearerToken((await headers()).get("authorization"));

  let supabase: SupabaseClient<Database>;
  let user: User | null;
  if (token) {
    supabase = createBearerClient(token);
    const { data, error } = await supabase.auth.getUser(token);
    user = error ? null : data.user;
  } else {
    supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  if (!isAccountUser(user)) {
    return UNAUTHENTICATED;
  }
  if (!(await hasMemberProfile(supabase, user.id))) {
    return NOT_A_MEMBER;
  }
  return { authorized: true, user, supabase };
}

/**
 * @deprecated Former name of {@link requireUser}, the same function: any
 * member, whatever their role. Kept for the Drive routes.
 */
export const checkAuthorization = requireUser;

/**
 * Whether `userId` is an admin or a superadmin, read with `supabase` (the
 * caller's own client, so row-level security applies). The Drive proxy uses
 * it for the whole-Drive root.
 */
export async function isAdmin(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (error) {
    console.error("Error checking admin status:", error);
    return false;
  }

  return isAdminRole(profile?.role);
}

/**
 * Check if the current user is authenticated and is an admin
 * Used in server components to check admin status
 * @returns Object with isAdmin boolean and user object (or null)
 */
export async function checkAdminAuth() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return { isAdmin: false, user: null };
  }

  const { data: userProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  return {
    isAdmin: isAdminRole(userProfile?.role),
    user: data.user,
  };
}
