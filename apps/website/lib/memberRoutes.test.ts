// Run with: npx tsx lib/memberRoutes.test.ts
//
// The members' API routes that act for the caller: only a member (an
// account with a profile row, utils/auth.ts requireUser) gets through, and
// each route answers refusals in the shape its client reads. The real
// routes run against the fakes of testing/routeFakes.ts: no e-mail, no
// database. Fake values only.
import assert from "node:assert/strict";
import {
  auth,
  fakeRehearsals,
  NextRequest,
  resetFakes,
  sentMail,
} from "./testing/routeFakes";

const contactMobile = await import("../app/api/contact/mobile/route");
const rehearsals = await import("../app/api/rehearsals/route");

const MEMBER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "member@example.com",
  displayName: "Prénom NOM",
};

function post(path: string, body: Record<string, unknown>) {
  return new NextRequest(`https://www.example.com${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer fake.access.token",
      "x-real-ip": "203.0.113.7",
    },
    body: JSON.stringify(body),
  });
}

// ------------------------------------------------------ /api/contact/mobile
// The app (support_contact_screen.dart) shows `message` on failure.
const appMessage = {
  subject: "Question générale",
  message: "Bonjour, une question de test.",
};
const sendFromApp = (body: Record<string, unknown> = appMessage) =>
  contactMobile.POST(post("/api/contact/mobile", body));

async function contactMobileAuthTests() {
  // A member: the support e-mail and the member's acknowledgement.
  resetFakes();
  auth.member = MEMBER;
  const ok = await sendFromApp();
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), {
    success: true,
    message: "Votre demande de contact a bien été envoyée",
  });
  assert.deepEqual(
    sentMail.map((m) => m.to),
    ["contact@example.org", "member@example.com"],
  );
  assert.ok(sentMail[1]?.html?.includes("Bonjour Prénom"));

  // No session, or an invalid one: 401, nothing sent.
  resetFakes();
  const signedOut = await sendFromApp();
  assert.equal(signedOut.status, 401);
  assert.deepEqual(await signedOut.json(), {
    success: false,
    message: "Session invalide ou expirée",
  });

  // An account without a profile row: 403, nothing sent.
  resetFakes();
  auth.refusal = { error: "Accès réservé aux membres", status: 403 };
  const notMember = await sendFromApp();
  assert.equal(notMember.status, 403);
  assert.deepEqual(await notMember.json(), {
    success: false,
    message: "Accès réservé aux membres",
  });

  // An account without an e-mail address: 401.
  resetFakes();
  auth.member = { ...MEMBER, email: undefined };
  assert.equal((await sendFromApp()).status, 401);
  assert.equal(sentMail.length, 0);
}

// ---------------------------------------------------------- /api/rehearsals
async function rehearsalsTests() {
  // A member: read with their own client (row-level security), not the
  // service role (whose fake here has no table reads).
  resetFakes();
  auth.member = MEMBER;
  const ok = await rehearsals.GET();
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), fakeRehearsals);
  assert.deepEqual(auth.reads, ["rehearsals"]);

  // Refusals pass through with their status.
  for (const refusal of [
    { error: "Non authentifié", status: 401 },
    { error: "Accès réservé aux membres", status: 403 },
  ] as const) {
    resetFakes();
    auth.refusal = refusal;
    const refused = await rehearsals.GET();
    assert.equal(refused.status, refusal.status);
    assert.deepEqual(await refused.json(), { error: refusal.error });
  }
}

await contactMobileAuthTests();
await rehearsalsTests();
console.log("memberRoutes: ok");
