// Run with: npx tsx lib/memberRoutes.test.ts
//
// The members' API routes that act for the caller: only a member (an
// account with a profile row, utils/auth.ts requireUser) gets through, each
// route answers refusals in the shape its client reads, and the two that
// send e-mail are limited per account (5 an hour) and in length. The real
// routes run against the fakes of testing/routeFakes.ts: no e-mail, no
// database. Fake values only.
import assert from "node:assert/strict";
import {
  auth,
  fakeRehearsals,
  limiter,
  NextRequest,
  resetFakes,
  sentMail,
} from "./testing/routeFakes";

const contactMobile = await import("../app/api/contact/mobile/route");
const deletionRequest =
  await import("../app/api/membres/demande-suppression/route");
const rehearsals = await import("../app/api/rehearsals/route");
const { RATE_LIMITED_MESSAGE } = await import("./formRateLimit");

console.warn = () => {};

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

async function contactMobileLimitTests() {
  // 5 an hour per account: the 6th is refused with the app's shape, and
  // another member is not affected.
  resetFakes();
  auth.member = MEMBER;
  for (let i = 1; i <= 5; i += 1) {
    assert.equal((await sendFromApp()).status, 200);
  }
  const limited = await sendFromApp();
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), {
    success: false,
    message: RATE_LIMITED_MESSAGE,
  });
  assert.equal(sentMail.length, 10);
  assert.deepEqual(
    limiter.calls.map((c) => c.args.p_scope),
    Array(6).fill("contact-mobile:user"),
  );
  auth.member = {
    ...MEMBER,
    id: "22222222-2222-4222-8222-222222222222",
    email: "autre@example.com",
  };
  assert.equal((await sendFromApp()).status, 200);

  // The count fails: the message still goes.
  resetFakes();
  auth.member = MEMBER;
  limiter.mode = "unreachable";
  assert.equal((await sendFromApp()).status, 200);
  assert.equal(sentMail.length, 2);

  // The app's longest message (2,000 characters) goes; beyond 5,000 or a
  // subject beyond 200 is refused before anything is counted or sent.
  resetFakes();
  auth.member = MEMBER;
  assert.equal(
    (await sendFromApp({ ...appMessage, message: "a".repeat(2000) })).status,
    200,
  );
  resetFakes();
  auth.member = MEMBER;
  for (const body of [
    { ...appMessage, message: "a".repeat(5001) },
    { ...appMessage, subject: "s".repeat(201) },
  ]) {
    const refused = await sendFromApp(body);
    assert.equal(refused.status, 400);
    const answer = await refused.json();
    assert.equal(answer.success, false);
    assert.equal(typeof answer.message, "string");
  }
  assert.equal(limiter.calls.length, 0);
  assert.equal(sentMail.length, 0);
}

// ------------------------------------------- /api/membres/demande-suppression
const requestDeletion = () =>
  deletionRequest.POST(
    new Request("https://www.example.com/api/membres/demande-suppression", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Merci pour tout." }),
    }),
  );

async function deletionRequestTests() {
  resetFakes();
  auth.member = MEMBER;
  for (let i = 1; i <= 5; i += 1) {
    assert.equal((await requestDeletion()).status, 200);
  }
  const limited = await requestDeletion();
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), {
    success: false,
    message: RATE_LIMITED_MESSAGE,
  });
  assert.equal(sentMail.length, 10);
  assert.ok(
    limiter.calls.every((c) => c.args.p_scope === "deletion-request:user"),
  );

  // Not a member: refused before anything is counted.
  resetFakes();
  auth.refusal = { error: "Accès réservé aux membres", status: 403 };
  assert.equal((await requestDeletion()).status, 403);
  assert.equal(limiter.calls.length, 0);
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
await contactMobileLimitTests();
await deletionRequestTests();
await rehearsalsTests();
console.log("memberRoutes: ok");
