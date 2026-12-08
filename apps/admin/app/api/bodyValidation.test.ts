// The routes of CODE-004 run as Next.js runs them, with the session, the
// Supabase clients and the website revalidation replaced by stubs (Node's
// in-thread module hooks, before the routes are imported). It checks the
// order of the refusals: the caller first (anonymous 401, member 403, the
// superadmin-only e-mail change), then the body, both before any database
// client exists; and that a write carries the parsed body, never the raw one.
import type { NextRequest } from "next/server";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

type Refused = { authorized: false; error: string; status: 401 | 403 };
type Auth =
  | { authorized: true; user: { id: string }; role: "admin" | "superadmin" }
  | Refused;
type Result = { data: unknown; error: unknown };

const state = {
  auth: { authorized: false, error: "Non authentifié", status: 401 } as Auth,
  /** Database clients created (session or service role). */
  clients: 0,
  /** Every query-builder call, in order: `["from", "cas"]`, `["insert", …]`. */
  calls: [] as unknown[][],
  /** What each awaited query answers, in order. */
  results: [] as Result[],
  /** Cloudinary files deleted: `[public id, options]`. */
  destroyed: [] as unknown[][],
  client: () => fakeClient(),
};
(globalThis as { __routeTest?: typeof state }).__routeTest = state;

const STUBS: Record<string, string> = {
  "@/utils/auth":
    "export const checkAuthorization = async () => globalThis.__routeTest.auth;",
  "@/utils/supabase/server":
    "export const createClient = async () => globalThis.__routeTest.client();",
  "@/utils/supabase/admin":
    "export const createAdminClient = () => globalThis.__routeTest.client();",
  "@/utils/revalidateWebsite":
    "export const REVALIDATE = { agenda: {} }; export const revalidateWebsiteAfterResponse = () => {};",
  "@/utils/events/documents": "export const removeEventFiles = async () => {};",
  "@/lib/cloudinary":
    "export const cloudinary = { uploader: { destroy: async (...args) => { globalThis.__routeTest.destroyed.push(args); return { result: 'ok' }; } } };",
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    const source = STUBS[specifier];
    if (source === undefined) return nextResolve(specifier, context);
    return {
      url: `data:text/javascript,${encodeURIComponent(source)}`,
      shortCircuit: true,
    };
  },
});

/** A Supabase client that records each call and answers from `results`. */
function fakeClient() {
  state.clients += 1;
  const query: object = new Proxy(
    {},
    {
      get(_target, property) {
        if (property === "then") {
          return (resolve: (result: Result) => void) =>
            resolve(state.results.shift() ?? { data: null, error: null });
        }
        return (...args: unknown[]) => {
          state.calls.push([String(property), ...args]);
          return query;
        };
      },
    },
  );
  return {
    from(table: string) {
      state.calls.push(["from", table]);
      return query;
    },
    rpc(name: string, args: unknown) {
      state.calls.push(["rpc", name, args]);
      return query;
    },
  };
}

// Everything that may reach a stubbed module is imported after the hooks.
const { toEventPayload, toRehearsalPayloads } =
  await import("../../utils/season/schedule");
const cas = await import("./cas/route");
const bugMessages = await import("./bug-messages/route");
const markRead = await import("./bug-messages/mark-read/route");
const rehearsals = await import("./rehearsals/route");
const rehearsal = await import("./rehearsals/[id]/route");
const events = await import("./events/route");
const users = await import("./users/route");
const usersEmail = await import("./users/email/route");
const projects = await import("./projects/route");
const project = await import("./projects/[id]/route");
const files = await import("./files/route");
const file = await import("./files/[id]/route");
const folders = await import("./folders/route");
const folder = await import("./folders/[id]/route");
const photos = await import("./anniversary/photos/route");
const inviteUsers = await import("./invite-users/route");

const ADMIN = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const ID = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
const ANONYMOUS: Refused = {
  authorized: false,
  error: "Non authentifié",
  status: 401,
};
const MEMBER: Refused = {
  authorized: false,
  error: "Non autorisé",
  status: 403,
};
const admin: Auth = { authorized: true, user: { id: ADMIN }, role: "admin" };
const superadmin: Auth = { ...admin, role: "superadmin" };

function reset(auth: Auth, results: Result[] = []) {
  state.auth = auth;
  state.clients = 0;
  state.calls = [];
  state.results = results;
  state.destroyed = [];
}

function request(method: string, body: unknown, query = "") {
  return new Request(`http://admin.test/api${query}`, {
    method,
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

// POST /api/users has a path that answers nothing (no account returned).
async function answer(response: Response | undefined) {
  assert.ok(response, "the handler answered");
  return { status: response.status, body: await response.json() };
}

/** Runs with console.error and console.warn silenced (the routes log). */
async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const { error, warn } = console;
  console.error = () => {};
  console.warn = () => {};
  try {
    return await run();
  } finally {
    console.error = error;
    console.warn = warn;
  }
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });

type Handler = (request: Request) => Promise<Response | undefined>;
/** Method, path, handler, and the query string the route reads, if any. */
const HANDLERS: [string, string, Handler, string?][] = [
  ["POST", "/api/cas", cas.POST],
  ["PATCH", "/api/cas", cas.PATCH],
  ["DELETE", "/api/cas", cas.DELETE],
  ["POST", "/api/bug-messages", bugMessages.POST],
  ["PATCH", "/api/bug-messages", bugMessages.PATCH],
  ["DELETE", "/api/bug-messages", bugMessages.DELETE],
  ["POST", "/api/bug-messages/mark-read", markRead.POST],
  ["POST", "/api/rehearsals", rehearsals.POST],
  ["PATCH", "/api/rehearsals/[id]", (r) => rehearsal.PATCH(r, params(ID))],
  ["POST", "/api/events", events.POST],
  ["PATCH", "/api/events", events.PATCH],
  ["DELETE", "/api/events", events.DELETE],
  ["POST", "/api/users", users.POST],
  ["PATCH", "/api/users", users.PATCH],
  ["PATCH", "/api/users/email", usersEmail.PATCH],
  ["POST", "/api/projects", projects.POST],
  ["PUT", "/api/projects", projects.PUT, `?id=${ID}`],
  ["PUT", "/api/projects/[id]", (r) => project.PUT(r, params(ID))],
  ["POST", "/api/files", files.POST],
  ["PATCH", "/api/files/[id]", (r) => file.PATCH(r, params(ID))],
  ["POST", "/api/folders", folders.POST],
  ["PATCH", "/api/folders/[id]", (r) => folder.PATCH(r, params(ID))],
  ["POST", "/api/invite-users", (r) => inviteUsers.POST(r as NextRequest)],
];

for (const [method, path, handler, query] of HANDLERS) {
  const label = `${method} ${path}`;

  // Anonymous and member: refused before the body is read.
  for (const caller of [ANONYMOUS, MEMBER]) {
    reset(caller);
    const sent = request(method, { created_by: ADMIN }, query);
    assert.deepEqual(
      await answer(await handler(sent)),
      { status: caller.status, body: { error: caller.error } },
      `${label}: ${caller.status}`,
    );
    assert.equal(sent.bodyUsed, false, `${label}: body left unread`);
    assert.equal(state.clients, 0, `${label}: no database client`);
  }

  // An admin's body with a column no screen sends: refused by name, and
  // nothing reaches the database. (The e-mail change is superadmin-only.)
  const signedIn = path === "/api/users/email" ? superadmin : admin;
  reset(signedIn);
  assert.deepEqual(
    await answer(
      await handler(request(method, { created_at: "2026-01-01" }, query)),
    ),
    { status: 400, body: { error: "Champs non modifiables : created_at" } },
    `${label}: unknown column`,
  );
  assert.equal(state.clients, 0, `${label}: unknown column, no client`);

  reset(signedIn);
  assert.deepEqual(
    await answer(await handler(request(method, "{", query))),
    { status: 400, body: { error: "Corps de requête invalide" } },
    `${label}: not JSON`,
  );
  assert.equal(state.clients, 0, `${label}: not JSON, no client`);
}

// --- The account routes keep their own refusals, after the parse ---
{
  // An admin cannot change a sign-in e-mail, whatever the body says.
  reset(admin);
  const sent = request("PATCH", { userId: ID, email: "new@example.com" });
  assert.deepEqual(await answer(await usersEmail.PATCH(sent)), {
    status: 403,
    body: {
      error: "Seul un super administrateur peut changer l'email d'un compte",
    },
  });
  assert.equal(sent.bodyUsed, false);
  assert.equal(state.clients, 0);

  // An admin cannot create an administrator: refused before any client.
  reset(admin);
  assert.deepEqual(
    await answer(
      await users.POST(
        request("POST", {
          email: "member@example.com",
          password: "test".repeat(6),
          role: "admin",
          display_name: "Prénom NOM",
        }),
      ),
    ),
    {
      status: 403,
      body: {
        error:
          "Seul un super administrateur peut créer un compte administrateur",
      },
    },
  );
  assert.equal(state.clients, 0);

  // Account options are never taken from the body.
  reset(superadmin);
  assert.deepEqual(
    await answer(
      await users.POST(
        request("POST", {
          email: "member@example.com",
          password: "test".repeat(6),
          role: "user",
          user_metadata: { role: "superadmin" },
        }),
      ),
    ),
    { status: 400, body: { error: "Champs non modifiables : user_metadata" } },
  );
  assert.equal(state.clients, 0);

  reset(superadmin);
  assert.deepEqual(
    await answer(
      await users.PATCH(request("PATCH", { userId: "moi", role: "admin" })),
    ),
    { status: 400, body: { error: "Champs invalides : userId" } },
  );
  assert.equal(state.clients, 0);
}

// --- What is written is the parsed body ---
{
  reset(admin, [
    {
      data: { id: ID, title: "CA d'octobre", date_from: "2026-10-12" },
      error: null,
    },
    { data: null, error: null },
  ]);
  const response = await cas.POST(
    request("POST", {
      title: "  CA d'octobre ",
      date_from: "2026-10-12",
      file_url: null,
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(state.calls.slice(0, 2), [
    ["from", "cas"],
    [
      "insert",
      [
        {
          title: "CA d'octobre",
          date_from: "2026-10-12",
          file_url: null,
          created_by: ADMIN,
        },
      ],
    ],
  ]);

  reset(admin, [{ data: { id: ID }, error: null }]);
  await cas.PATCH(request("PATCH", { id: ID, title: "CA" }));
  assert.deepEqual(state.calls.slice(0, 3), [
    ["from", "cas"],
    ["update", { title: "CA" }],
    ["eq", "id", ID],
  ]);
}
{
  // A message is reworded by its sender only, and only its text changes.
  reset(admin, [
    { data: { sender_id: ADMIN }, error: null },
    { data: { id: ID, message: "Corrigé", sender: [] }, error: null },
  ]);
  const reworded = await bugMessages.PATCH(
    request("PATCH", { id: ID, message: " Corrigé " }),
  );
  assert.equal(reworded.status, 200);
  assert.deepEqual(
    state.calls.find(([method]) => method === "update"),
    ["update", { message: "Corrigé" }],
  );

  reset(admin, [{ data: { sender_id: ID }, error: null }]);
  assert.deepEqual(
    await answer(
      await bugMessages.PATCH(request("PATCH", { id: ID, message: "Corrigé" })),
    ),
    {
      status: 403,
      body: { error: "Vous n'êtes pas autorisé à modifier ce message" },
    },
  );
  assert.equal(
    state.calls.some(([method]) => method === "update"),
    false,
  );
}
{
  const rows = toRehearsalPayloads({
    name: "Répétition générale",
    group_type: "Tous",
    date: new Date(2026, 10, 3),
    place: "Salle des fêtes",
    address: "",
    room: "",
    start_time: "19:30",
    end_time: "21:30",
    repeat: true,
    repeat_interval: 1,
    repeat_until: new Date(2026, 10, 17),
  });
  reset(admin, [{ data: [], error: null }]);
  assert.equal((await rehearsals.POST(request("POST", rows))).status, 201);
  assert.deepEqual(state.calls.slice(0, 2), [
    ["from", "rehearsals"],
    ["insert", rows],
  ]);

  reset(admin, [{ data: {}, error: null }]);
  assert.equal((await rehearsals.POST(request("POST", rows[0]))).status, 201);
  assert.deepEqual(state.calls[1], ["insert", [rows[0]]]);

  reset(admin, [{ data: { id: ID }, error: null }]);
  await rehearsal.PATCH(request("PATCH", rows[0]), params(ID));
  assert.deepEqual(state.calls.slice(0, 3), [
    ["from", "rehearsals"],
    ["update", rows[0]],
    ["eq", "id", ID],
  ]);

  reset(admin);
  assert.deepEqual(
    await answer(
      await rehearsal.PATCH(request("PATCH", rows[0]), params("12")),
    ),
    { status: 404, body: { error: "Répétition introuvable" } },
  );
  assert.equal(state.clients, 0);
}
{
  const event = toEventPayload({
    title: "Week-end choral",
    date_from: new Date(2026, 10, 14),
    date_to: undefined,
    time: "09:30",
    location: "Centre de vacances",
    responsible_name: "Prénom NOM",
    responsible_email: "",
    event_type: "sejour",
    description: "",
    link: "",
    is_public: false,
  });
  reset(admin, [{ data: null, error: null }]);
  assert.equal((await events.POST(request("POST", event))).status, 200);
  assert.deepEqual(state.calls, [
    ["from", "events"],
    ["insert", [event]],
  ]);

  reset(admin, [{ data: null, error: null }]);
  await events.PATCH(request("PATCH", { id: ID, ...event }));
  assert.deepEqual(state.calls, [
    ["from", "events"],
    ["update", event],
    ["eq", "id", ID],
  ]);

  // « Pour qui ? » (member groups): every member is the plain insert; some
  // groups go through save_event_with_audience(), the event and its groups
  // in one transaction.
  const CA = "00000000-0000-4000-8000-00000000000a";
  reset(admin, [{ data: null, error: null }]);
  assert.equal(
    (await events.POST(request("POST", { ...event, audience: [] }))).status,
    200,
  );
  assert.deepEqual(state.calls, [
    ["from", "events"],
    ["insert", [event]],
  ]);

  reset(admin, [{ data: ID, error: null }]);
  assert.equal(
    (
      await events.POST(
        request("POST", { ...event, audience: [CA, CA.toUpperCase()] }),
      )
    ).status,
    200,
  );
  assert.deepEqual(state.calls, [
    ["rpc", "save_event_with_audience", { p_event: event, p_group_ids: [CA] }],
  ]);

  // An edit reads the row, so the columns not sent keep their value.
  const stored = { ...event, description: "Gardée", time: "09:30:00" };
  reset(admin, [
    { data: stored, error: null },
    { data: ID, error: null },
  ]);
  assert.equal(
    (
      await events.PATCH(
        request("PATCH", { id: ID, title: "Réunion du CA", audience: [CA] }),
      )
    ).status,
    200,
  );
  assert.deepEqual(state.calls.at(-1), [
    "rpc",
    "save_event_with_audience",
    {
      p_event: { ...stored, title: "Réunion du CA" },
      p_group_ids: [CA],
      p_id: ID,
    },
  ]);

  // The migration's own refusal reaches the admin in its words.
  reset(admin, [
    { data: stored, error: null },
    {
      data: null,
      error: {
        code: "23514",
        message: "Un événement réservé à des groupes ne peut pas être public",
      },
    },
  ]);
  assert.deepEqual(
    await answer(
      await events.PATCH(
        request("PATCH", { id: ID, is_public: true, audience: [CA] }),
      ),
    ),
    {
      status: 400,
      body: {
        status: 400,
        error: "Un événement réservé à des groupes ne peut pas être public",
      },
    },
  );

  // Before the migration, « Tous les membres » still saves (plain update).
  reset(admin, [
    { data: stored, error: null },
    { data: null, error: { code: "PGRST202", message: "not found" } },
    { data: null, error: null },
  ]);
  assert.equal(
    (
      await events.PATCH(
        request("PATCH", { id: ID, title: "Week-end", audience: [] }),
      )
    ).status,
    200,
  );
  assert.deepEqual(state.calls.slice(-3), [
    ["from", "events"],
    ["update", { title: "Week-end" }],
    ["eq", "id", ID],
  ]);
  // …but a group event can't be saved there: 503, said plainly.
  reset(admin, [
    { data: null, error: { code: "PGRST202", message: "not found" } },
  ]);
  const early = await answer(
    await events.POST(request("POST", { ...event, audience: [CA] })),
  );
  assert.equal(early.status, 503);
  assert.equal(early.body.notInstalled, true);

  // An audience holds group ids only: refused before any client.
  reset(admin);
  assert.equal(
    (await events.POST(request("POST", { ...event, audience: ["ca"] }))).status,
    400,
  );
  assert.equal(state.clients, 0);

  // A value the database refuses: a French 400, never its own message.
  reset(admin, [
    {
      data: null,
      error: { code: "22P02", message: 'invalid input syntax for type "x"' },
    },
  ]);
  assert.deepEqual(
    await quietly(async () =>
      answer(await events.POST(request("POST", event))),
    ),
    { status: 400, body: { error: "Valeurs refusées par la base de données" } },
  );
}

// --- Invitations: a list, at most MAX_INVITATIONS, within the time limit ---
{
  assert.equal(inviteUsers.maxDuration, 300);
  reset(admin);
  assert.deepEqual(
    await answer(
      await inviteUsers.POST(
        request("POST", { invitations: [] }) as NextRequest,
      ),
    ),
    { status: 400, body: { error: "Champs non modifiables : invitations" } },
  );
  reset(admin);
  assert.deepEqual(
    await answer(await inviteUsers.POST(request("POST", {}) as NextRequest)),
    { status: 400, body: { error: "Champs invalides : emails" } },
  );
  assert.equal(state.clients, 0);
}

// --- Concert stories (« Histoires de concerts ») ---
{
  const PROGRAM = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e";
  const story = {
    name: "Concert de Noël",
    sub_name: null,
    slug: "concert-de-noel-2026",
    date: "2026-12-20",
    author_name: null,
    explanation: "Un concert",
    text1: null,
    text2: null,
    banniere_photographer_name: "Prénom NOM",
    banniere_photographer_url: "https://www.example.com",
    image2_photographer_name: null,
    image2_photographer_url: null,
    image3_photographer_name: null,
    image3_photographer_url: null,
    banniere: "Site/concerts/concert-de-noel-2026/a1b2c3",
    display_order: 4,
  };

  // What the dialog sends is written as sent.
  reset(admin, [{ data: { id: ID }, error: null }]);
  assert.equal((await projects.POST(request("POST", story))).status, 200);
  assert.deepEqual(state.calls.slice(0, 2), [
    ["from", "projects"],
    ["insert", story],
  ]);

  // The reorder sends one column.
  reset(admin, [{ data: { id: ID }, error: null }]);
  await project.PUT(request("PUT", { display_order: 2 }), params(ID));
  assert.deepEqual(state.calls.slice(0, 3), [
    ["from", "projects"],
    ["update", { display_order: 2 }],
    ["eq", "id", ID],
  ]);

  // An empty image, a credit link with another scheme, a missing slug:
  // refused by field name, before any client.
  for (const [body, field] of [
    [{ ...story, image: "" }, "image"],
    [
      { ...story, banniere_photographer_url: "data:text/plain,x" },
      "banniere_photographer_url",
    ],
    [{ ...story, slug: undefined }, "slug"],
  ] as const) {
    reset(admin);
    assert.deepEqual(
      await answer(await projects.POST(request("POST", body))),
      { status: 400, body: { error: `Champs invalides : ${field}` } },
      field,
    );
    assert.equal(state.clients, 0);
  }
  reset(admin);
  assert.deepEqual(
    await answer(
      await project.PUT(request("PUT", { press_articles: [] }), params(ID)),
    ),
    { status: 400, body: { error: "Champs non modifiables : press_articles" } },
  );

  // A slug already taken: the database's refusal in French.
  reset(admin, [
    {
      data: null,
      error: { code: "23505", message: "duplicate key projects_slug_key" },
    },
  ]);
  assert.deepEqual(
    await quietly(async () =>
      answer(await projects.POST(request("POST", story))),
    ),
    { status: 409, body: { error: "Cet élément existe déjà" } },
  );

  // Deleting a story deletes its own uploads only; the row goes either way.
  reset(admin, [
    {
      data: {
        image: "Site/home/concerts/voyage_operas",
        banniere: "Site/concerts/concert-de-noel-2026/a1b2c3",
        image2: "Site/gallery/d4e5f6",
        image3: null,
      },
      error: null,
    },
    { data: null, error: null },
  ]);
  const deleted = await quietly(async () =>
    answer(await project.DELETE(request("DELETE", null), params(ID))),
  );
  assert.deepEqual(deleted, { status: 200, body: { success: true } });
  assert.deepEqual(state.destroyed, [
    ["Site/concerts/concert-de-noel-2026/a1b2c3", { resource_type: "image" }],
  ]);
  assert.deepEqual(state.calls.slice(-3), [
    ["from", "projects"],
    ["delete"],
    ["eq", "id", ID],
  ]);

  // A campaign photo: its file goes only when it is in a campaign folder.
  reset(admin, [
    { data: { image_url: "Site/gallery/d4e5f6" }, error: null },
    { data: null, error: null },
  ]);
  const photo = await quietly(async () =>
    answer(await photos.DELETE(request("DELETE", null, `?id=${ID}`))),
  );
  assert.deepEqual(photo, { status: 200, body: { success: true } });
  assert.deepEqual(state.destroyed, []);
  reset(admin, [
    { data: { image_url: "Site/anniversary/photos/d4e5f6" }, error: null },
    { data: null, error: null },
  ]);
  await quietly(async () =>
    photos.DELETE(request("DELETE", null, `?id=${ID}`)),
  );
  assert.deepEqual(state.destroyed, [
    ["Site/anniversary/photos/d4e5f6", { resource_type: "image" }],
  ]);

  // --- Work files and folders (old Storage explorer) ---
  const upload = {
    name: "Partition.pdf",
    original_name: "Partition.pdf",
    size: 1024,
    mime_type: "application/pdf",
    storage_path: `${PROGRAM}/${ID}/1700000000000_Partition.pdf`,
    program_id: PROGRAM,
    group_id: ID,
  };
  reset(admin, [{ data: { id: ID }, error: null }]);
  assert.equal((await files.POST(request("POST", upload))).status, 200);
  assert.deepEqual(state.calls.slice(0, 2), [
    ["from", "files"],
    ["insert", [{ ...upload, uploaded_by: ADMIN }]],
  ]);

  // The recorded path must be this program and group's upload path.
  for (const storage_path of [
    `${PROGRAM}/${ADMIN}/1700000000000_Partition.pdf`,
    `${PROGRAM}/${ID}/sub/1700000000000_Partition.pdf`,
    "avatars/other.pdf",
  ]) {
    reset(admin);
    assert.deepEqual(
      await answer(
        await files.POST(request("POST", { ...upload, storage_path })),
      ),
      { status: 400, body: { error: "Champs invalides : storage_path" } },
      storage_path,
    );
    assert.equal(state.clients, 0);
  }
  reset(admin);
  assert.deepEqual(
    await answer(
      await files.POST(request("POST", { ...upload, uploaded_by: ID })),
    ),
    { status: 400, body: { error: "Champs non modifiables : uploaded_by" } },
  );

  // A database failure answers in French, never with its own message.
  reset(admin, [
    { data: null, error: { message: "relation files: permission denied" } },
  ]);
  assert.deepEqual(
    await quietly(async () =>
      answer(await files.POST(request("POST", upload))),
    ),
    { status: 500, body: { error: "Failed to save the file" } },
  );

  reset(admin, [
    { data: { path: "Saison 2026" }, error: null },
    { data: { id: ID }, error: null },
  ]);
  await folders.POST(
    request("POST", {
      name: "Alto",
      program_id: PROGRAM,
      group_id: ID,
      parent_folder_id: ADMIN,
    }),
  );
  assert.deepEqual(
    state.calls.find(([method]) => method === "insert"),
    [
      "insert",
      [
        {
          name: "Alto",
          program_id: PROGRAM,
          group_id: ID,
          parent_folder_id: ADMIN,
          path: "Saison 2026/Alto",
        },
      ],
    ],
  );
}

console.log(
  `admin API bodies (CODE-004): ${HANDLERS.length} handlers, all assertions passed`,
);
