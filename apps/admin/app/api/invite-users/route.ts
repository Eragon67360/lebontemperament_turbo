// app/api/invite-users/route.ts
import { parsePatchBody, readJson } from "@/utils/anniversary/patchSchemas";
import { checkAuthorization } from "@/utils/auth";
import { inviteRedirectUrl, sendInvitations } from "@/utils/invitations";
import { createAdminClient } from "@/utils/supabase/admin";
import { inviteUsersSchema } from "@/utils/users/apiSchemas";
import { NextRequest, NextResponse } from "next/server";

// Invitations go out in throttled batches (10 per second, at most
// MAX_INVITATIONS per request): well within this limit.
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    // Inviting creates accounts: admins and superadmins only.
    const auth = await checkAuthorization();
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // `{ emails: [{ email, displayName }] }` and nothing else; the sender
    // and the link's landing page are the server's.
    const parsed = parsePatchBody(inviteUsersSchema, await readJson(request));
    if (!parsed.ok) {
      return NextResponse.json(
        { error: parsed.error },
        { status: parsed.status },
      );
    }

    // Same sender as the roster sync: batches of 10, a pause between them.
    const allResults = await sendInvitations(
      createAdminClient(),
      parsed.data.emails,
      {
        invitedBy: auth.user.email || "admin@lebontemperament.com",
        redirectTo: inviteRedirectUrl(),
      },
    );

    const successfulInvitations = allResults.filter((result) => result.success);
    const failedInvitations = allResults.filter((result) => !result.success);

    return NextResponse.json({
      invitationResults: allResults,
      summary: {
        total: allResults.length,
        successful: successfulInvitations.length,
        failed: failedInvitations.length,
      },
    });
  } catch (error) {
    console.error("Invitation error:", error);
    return NextResponse.json({ error: "Erreur du serveur" }, { status: 500 });
  }
}
