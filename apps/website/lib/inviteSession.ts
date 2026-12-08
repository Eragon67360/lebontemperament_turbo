// lib/inviteSession.ts
//
// The invitation link (`/auth/create-profile#access_token=…&refresh_token=…`)
// signs the invited member in, so they can choose a password. The page
// adopts the session in the link only as the sign-in paths do: another
// account signed in in this browser is signed out first, and the session is
// kept only for a member (an account with a profile row).

import type { Database } from "@repo/domain/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { keepMemberSession } from "./memberSession";

/**
 * The account id (`sub`) an access token names, read without checking its
 * signature: only to compare it with the session already in this browser.
 * Null when the token can't be read.
 */
export function accessTokenSubject(token: string): string | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const sub =
      claims && typeof claims === "object" && "sub" in claims
        ? claims.sub
        : null;
    return typeof sub === "string" && sub ? sub : null;
  } catch {
    return null;
  }
}

export type InvitationTokens = { accessToken: string; refreshToken: string };

/**
 * Takes the session of the invitation link in this browser: "ok" when the
 * invited account is a member's and is now signed in; "invalid" when the
 * link's session can't be used (expired or used link, or an account without
 * a profile row, which is signed out again). A session of another account
 * already in this browser is signed out first (this browser only), so the
 * password chosen next can only be the invited account's.
 */
export async function adoptInvitationSession(
  supabase: SupabaseClient<Database>,
  { accessToken, refreshToken }: InvitationTokens,
): Promise<"ok" | "invalid"> {
  const {
    data: { session: current },
  } = await supabase.auth.getSession();
  if (current && current.user.id !== accessTokenSubject(accessToken)) {
    await supabase.auth.signOut({ scope: "local" });
  }

  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: refreshToken,
  });
  if (error || !data.user) return "invalid";

  return (await keepMemberSession(supabase, data.user)) ? "ok" : "invalid";
}
