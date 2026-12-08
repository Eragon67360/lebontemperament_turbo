// Run with: npx tsx lib/publicForms.test.ts
//
// The public forms that send e-mail (audit SEC-010): past the per-IP, the
// per-recipient or the daily limit they answer 429 and store and send
// nothing; a field longer than FORM_MAX_LENGTH is a 400, before anything is
// counted; when the limit can't be checked, they still work; the e-mail to the address the
// visitor typed repeats nothing they typed. The real routes run against the
// fakes of testing/routeFakes.ts: no e-mail, no database. Fake values only.
import assert from "node:assert/strict";
import {
  afterTasks,
  auth,
  featureFlags,
  inserted,
  limiter,
  NextRequest,
  resetFakes,
  runAfterTasks,
  sentMail,
  type SentMail,
} from "./testing/routeFakes";

process.env.ADMIN_EMAIL = "admin@example.org";
delete process.env.GOOGLE_APPS_SCRIPT_URL;

const contact = await import("../app/api/contact/route");
const subscribe = await import("../app/api/subscribe/route");
const memory = await import("../app/api/anniversary/submit-memory/route");
const { hashKey, RATE_LIMITED_MESSAGE } = await import("./formRateLimit");

/** The form's daily total (everyone together) as if already reached. */
function dailyTotalReached(form: "contact" | "subscribe" | "memory") {
  limiter.counted.set(`${form}:all|${hashKey("all")}`, 150);
}

const warnings: string[] = [];
console.warn = (...args: unknown[]) => {
  warnings.push(args.map(String).join(" "));
};

function post(path: string, body: Record<string, unknown>, ip = "203.0.113.7") {
  return new NextRequest(`https://www.example.com${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify(body),
  });
}

const FAILING = ["missing-function", "unreachable", "no-key"] as const;

/** The e-mail to the address the visitor typed repeats none of `typed`. */
function repeatsNothingTyped(mail: SentMail | undefined, typed: string[]) {
  assert.ok(mail, "no confirmation sent");
  const text = `${mail.subject ?? ""}\n${mail.html ?? ""}`;
  for (const value of typed) {
    assert.ok(!text.includes(value), `the confirmation repeats « ${value} »`);
  }
}

// ------------------------------------------------------------- /api/contact
const contactBody = (email: string) => ({
  firstName: "Zoé",
  lastName: "TESTNOM",
  email,
  subject: "Sujet-unique",
  message: "Message-unique <b>gras</b>",
  fillTimeMs: 12000,
});
const sendContact = (email: string, ip?: string) =>
  contact.POST(post("/api/contact", contactBody(email), ip));

async function contactTests() {
  // Allowed: the association's e-mail and the visitor's confirmation.
  resetFakes();
  const ok = await sendContact("visiteur@example.com");
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), {
    success: true,
    message: "Votre demande de contact a bien été envoyée",
  });
  assert.deepEqual(
    sentMail.map((m) => m.to),
    ["contact@example.org", "visiteur@example.com"],
  );
  // The confirmation is fixed text; the association's e-mail has it all.
  const [toAssociation, toVisitor] = sentMail;
  repeatsNothingTyped(toVisitor, [
    "Zoé",
    "TESTNOM",
    "Sujet-unique",
    "Message-unique",
    "gras",
  ]);
  for (const value of [
    "Zoé",
    "TESTNOM",
    "Sujet-unique",
    "Message-unique &lt;b&gt;gras&lt;/b&gt;",
  ]) {
    assert.ok(toAssociation?.html?.includes(value), value);
  }

  // 5 per IP: the 6th from the same address is refused and sends nothing.
  resetFakes();
  for (let i = 1; i <= 5; i += 1) {
    assert.equal((await sendContact(`visiteur${i}@example.com`)).status, 200);
  }
  const limited = await sendContact("visiteur6@example.com");
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), {
    success: false,
    message: RATE_LIMITED_MESSAGE,
  });
  assert.equal(sentMail.length, 10);
  assert.ok(sentMail.every((m) => m.to !== "visiteur6@example.com"));
  // Another visitor isn't affected.
  assert.equal(
    (await sendContact("visiteur6@example.com", "198.51.100.9")).status,
    200,
  );

  // 3 per recipient, from any IP and however the address is written.
  resetFakes();
  const addresses = [
    "cible@example.com",
    "Cible+1@example.com",
    "CIBLE+2@Example.com",
    "cible+3@example.com",
  ];
  const statuses = [];
  for (const [i, address] of addresses.entries()) {
    statuses.push((await sendContact(address, `198.51.100.${i + 1}`)).status);
  }
  assert.deepEqual(statuses, [200, 200, 200, 429]);
  assert.equal(sentMail.length, 6);
  assert.ok(sentMail.every((m) => m.to !== "cible+3@example.com"));

  // The limit can't be checked: the message still goes, with a warning.
  for (const mode of FAILING) {
    resetFakes();
    limiter.mode = mode;
    warnings.length = 0;
    assert.equal((await sendContact("visiteur@example.com")).status, 200, mode);
    assert.equal(sentMail.length, 2, mode);
    assert.ok(
      warnings.some((w) => w.includes("[rate-limit] contact")),
      mode,
    );
  }

  // Honeypot and invalid requests: nothing counted, nothing sent.
  resetFakes();
  await contact.POST(
    post("/api/contact", {
      ...contactBody("visiteur@example.com"),
      website: "x",
    }),
  );
  assert.equal((await sendContact("not-an-address")).status, 400);
  assert.equal(limiter.calls.length, 0);
  assert.equal(sentMail.length, 0);

  // Too long: 400, nothing counted or sent. At the limit, it goes.
  resetFakes();
  for (const field of [
    { firstName: "p".repeat(101) },
    { lastName: "n".repeat(101) },
    { subject: "s".repeat(201) },
    { message: "m".repeat(5001) },
    { email: `${"e".repeat(320)}@example.com` },
  ]) {
    const refused = await contact.POST(
      post("/api/contact", {
        ...contactBody("visiteur@example.com"),
        ...field,
      }),
    );
    assert.equal(refused.status, 400, Object.keys(field)[0]);
    assert.equal((await refused.json()).success, false);
  }
  assert.equal(limiter.calls.length, 0);
  assert.equal(sentMail.length, 0);
  assert.equal(
    (
      await contact.POST(
        post("/api/contact", {
          ...contactBody("visiteur@example.com"),
          firstName: "p".repeat(100),
          subject: "s".repeat(200),
          message: "m".repeat(5000),
        }),
      )
    ).status,
    200,
  );

  // The day's total reached: refused for a new visitor too, nothing sent.
  resetFakes();
  dailyTotalReached("contact");
  const closed = await sendContact("nouveau@example.com", "192.0.2.44");
  assert.equal(closed.status, 429);
  assert.deepEqual(await closed.json(), {
    success: false,
    message: RATE_LIMITED_MESSAGE,
  });
  assert.equal(sentMail.length, 0);
}

// ----------------------------------------------------------- /api/subscribe
const sendSubscribe = (email: string, ip?: string) =>
  subscribe.POST(post("/api/subscribe", { email }, ip));

async function subscribeTests() {
  // Allowed: the e-mails go after the answer.
  resetFakes();
  const ok = await sendSubscribe("lecteur@example.com");
  assert.equal(ok.status, 200);
  assert.equal(afterTasks.length, 1);
  await runAfterTasks();
  assert.deepEqual(
    sentMail.map((m) => m.to),
    ["admin@example.org", "lecteur@example.com"],
  );
  repeatsNothingTyped(sentMail[1], ["lecteur"]);

  // 5 per IP: the 6th is refused and queues nothing.
  resetFakes();
  for (let i = 1; i <= 5; i += 1) {
    assert.equal((await sendSubscribe(`lecteur${i}@example.com`)).status, 200);
  }
  const limited = await sendSubscribe("lecteur6@example.com");
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), { error: RATE_LIMITED_MESSAGE });
  assert.equal(afterTasks.length, 5);
  await runAfterTasks();
  assert.equal(sentMail.length, 10);
  assert.ok(sentMail.every((m) => m.to !== "lecteur6@example.com"));

  // 3 per recipient.
  resetFakes();
  const statuses = [];
  for (let i = 1; i <= 4; i += 1) {
    statuses.push(
      (await sendSubscribe("lecteur@example.com", `198.51.100.${i}`)).status,
    );
  }
  assert.deepEqual(statuses, [200, 200, 200, 429]);
  assert.equal(afterTasks.length, 3);

  // The day's total reached: refused, nothing queued.
  resetFakes();
  dailyTotalReached("subscribe");
  assert.equal((await sendSubscribe("nouveau@example.com")).status, 429);
  assert.equal(afterTasks.length, 0);

  // The limit can't be checked: the sign-up still goes.
  for (const mode of FAILING) {
    resetFakes();
    limiter.mode = mode;
    assert.equal(
      (await sendSubscribe("lecteur@example.com")).status,
      200,
      mode,
    );
    assert.equal(afterTasks.length, 1, mode);
  }
}

// ----------------------------------------------- /api/anniversary/submit-memory
const memoryBody = (email: string) => ({
  name: "Zoé TESTNOM",
  email,
  message: "Souvenir-unique <i>italique</i>",
  year: "1987",
  fillTimeMs: 12000,
});
const sendMemory = (email: string, ip?: string) =>
  memory.POST(post("/api/anniversary/submit-memory", memoryBody(email), ip));

async function memoryTests() {
  // Allowed: stored, the visitor's confirmation and the admin's notice.
  resetFakes();
  const ok = await sendMemory("ancien@example.com");
  assert.equal(ok.status, 200);
  const answer = await ok.json();
  assert.equal(answer.success, true);
  assert.equal(typeof answer.id, "string");
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0]?.table, "anniversary_memories");
  // Stored by the server once every check has passed, not by the visitor's
  // session; only the pending row's own columns.
  assert.equal(inserted[0]?.via, "service-role");
  assert.deepEqual(Object.keys(inserted[0]?.row ?? {}).sort(), [
    "email",
    "id",
    "is_approved",
    "is_featured",
    "message",
    "name",
    "year",
  ]);
  assert.deepEqual(
    sentMail.map((m) => m.to),
    ["ancien@example.com", "admin@example.org"],
  );
  // The confirmation is fixed text; the admin's notice has it all.
  const [toVisitor, toAdmin] = sentMail;
  repeatsNothingTyped(toVisitor, [
    "Zoé",
    "TESTNOM",
    "Souvenir-unique",
    "italique",
    "1987",
  ]);
  for (const value of [
    "Zoé TESTNOM",
    "Souvenir-unique &lt;i&gt;italique&lt;/i&gt;",
    "1987",
  ]) {
    assert.ok(toAdmin?.html?.includes(value), value);
  }

  // 5 per IP: the 6th is refused, nothing stored or sent.
  resetFakes();
  for (let i = 1; i <= 5; i += 1) {
    assert.equal((await sendMemory(`ancien${i}@example.com`)).status, 200);
  }
  const limited = await sendMemory("ancien6@example.com");
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), { error: RATE_LIMITED_MESSAGE });
  assert.equal(inserted.length, 5);
  assert.equal(sentMail.length, 10);
  assert.ok(sentMail.every((m) => m.to !== "ancien6@example.com"));

  // 3 per recipient.
  resetFakes();
  const statuses = [];
  for (let i = 1; i <= 4; i += 1) {
    statuses.push(
      (await sendMemory("ancien@example.com", `198.51.100.${i}`)).status,
    );
  }
  assert.deepEqual(statuses, [200, 200, 200, 429]);
  assert.equal(inserted.length, 3);
  assert.equal(sentMail.length, 6);

  // Too long: 400, nothing counted, stored or sent.
  resetFakes();
  for (const field of [
    { name: "n".repeat(101) },
    { message: "m".repeat(3001) },
    { email: `${"e".repeat(320)}@example.com` },
  ]) {
    const refused = await memory.POST(
      post("/api/anniversary/submit-memory", {
        ...memoryBody("ancien@example.com"),
        ...field,
      }),
    );
    assert.equal(refused.status, 400, Object.keys(field)[0]);
  }
  assert.equal(limiter.calls.length, 0);
  assert.equal(inserted.length, 0);
  assert.equal(sentMail.length, 0);

  // The day's total reached: refused, nothing stored or sent.
  resetFakes();
  dailyTotalReached("memory");
  assert.equal((await sendMemory("nouveau@example.com")).status, 429);
  assert.equal(inserted.length, 0);
  assert.equal(sentMail.length, 0);

  // The limit can't be checked: the memory is still saved and acknowledged.
  for (const mode of ["missing-function", "unreachable"] as const) {
    resetFakes();
    limiter.mode = mode;
    assert.equal((await sendMemory("ancien@example.com")).status, 200, mode);
    assert.equal(inserted.length, 1, mode);
    assert.equal(sentMail.length, 2, mode);
  }
  // Without the service-role key nothing can be stored: an error, and
  // nothing is sent.
  resetFakes();
  limiter.mode = "no-key";
  assert.equal((await sendMemory("ancien@example.com")).status, 500);
  assert.equal(inserted.length, 0);
  assert.equal(sentMail.length, 0);

  // The anniversary is switched off: 404, nothing counted, stored or sent;
  // an admin may still use the form (as they may preview the page).
  resetFakes();
  featureFlags.anniversary = false;
  const closed = await sendMemory("ancien@example.com");
  assert.equal(closed.status, 404);
  assert.deepEqual(await closed.json(), { error: "Not found" });
  assert.equal(limiter.calls.length, 0);
  assert.equal(inserted.length, 0);
  assert.equal(sentMail.length, 0);
  auth.isAdmin = true;
  assert.equal((await sendMemory("ancien@example.com")).status, 200);

  // Fields that are not text, or only spaces: 400 (not a server error),
  // nothing counted.
  resetFakes();
  for (const field of [
    { email: ["ancien@example.com"] },
    { email: { address: "ancien@example.com" } },
    { name: 42 },
    { message: true },
    { name: "   " },
    { message: " \n " },
  ]) {
    const refused = await memory.POST(
      post("/api/anniversary/submit-memory", {
        ...memoryBody("ancien@example.com"),
        ...field,
      }),
    );
    assert.equal(refused.status, 400, JSON.stringify(field));
  }
  assert.equal(limiter.calls.length, 0);
  assert.equal(inserted.length, 0);
}

await contactTests();
await subscribeTests();
await memoryTests();
console.log("publicForms: ok");
