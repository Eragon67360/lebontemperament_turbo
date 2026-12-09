// POST and DELETE /api/users/profile-picture as Next.js runs them, with the
// session and the Supabase clients replaced by stubs (as in
// bodyValidation.test.ts). It checks the order of the writes: the new file,
// then the profile, then the previous file, which is removed only when it is
// the member's own upload; a failed step leaves the photo as it was.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

type Result = { data?: unknown; error: unknown };

const state = {
  /** Every Storage and profile write, in order. */
  steps: [] as unknown[][],
  profile: { data: null, error: null } as Result,
  uploadError: null as unknown,
  updateError: null as unknown,
  client: () => fakeClient(),
};
(globalThis as { __photoTest?: typeof state }).__photoTest = state;

const STUBS: Record<string, string> = {
  "@/utils/auth":
    "export const checkAuthorization = async () => ({ authorized: true, user: { id: 'admin' }, role: 'admin' });",
  "@/utils/supabase/server":
    "export const createClient = async () => globalThis.__photoTest.client();",
  "@/utils/supabase/admin":
    "export const createAdminClient = () => globalThis.__photoTest.client();",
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

const HOST = "https://project.example.com";
const publicUrl = (name: string) =>
  `${HOST}/storage/v1/object/public/profile-pictures/${name}`;

function fakeClient() {
  return {
    from() {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => state.profile,
        update(values: unknown) {
          state.steps.push(["update", values]);
          return { eq: async () => ({ error: state.updateError }) };
        },
      };
      return query;
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (name: string) => {
          state.steps.push(["upload", bucket, name]);
          return { error: state.uploadError };
        },
        remove: async (names: string[]) => {
          state.steps.push(["remove", bucket, names]);
          return { error: null };
        },
        getPublicUrl: (name: string) => ({
          data: { publicUrl: publicUrl(name) },
        }),
      }),
    },
  };
}

const route = await import("./users/profile-picture/route");

const USER = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const OTHER = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0,
]);

function reset(storedUrl: string | null, profileExists = true) {
  state.steps = [];
  state.profile = {
    data: profileExists ? { profile_picture_url: storedUrl } : null,
    error: null,
  };
  state.uploadError = null;
  state.updateError = null;
}

function upload() {
  const form = new FormData();
  form.append("file", new File([PNG], "photo.png", { type: "image/png" }));
  form.append("userId", USER);
  return route.POST(
    new Request("http://admin.test/api/users/profile-picture", {
      method: "POST",
      body: form,
    }),
  );
}

const remove = (userId = USER) =>
  route.DELETE(
    new Request(
      `http://admin.test/api/users/profile-picture?userId=${userId}`,
      { method: "DELETE" },
    ),
  );

async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const { error } = console;
  console.error = () => {};
  try {
    return await run();
  } finally {
    console.error = error;
  }
}

const OLD = `${USER}_1700000000000.jpg`;
const isNewName = (name: unknown) =>
  typeof name === "string" && /^[0-9a-f-]{36}_\d+\.png$/.test(name);

// --- Replace: upload, point the profile at it, then remove the old file ---
{
  reset(publicUrl(OLD));
  const response = await upload();
  assert.equal(response.status, 200);
  const [uploaded, updated, removed, ...rest] = state.steps;
  assert.equal(uploaded?.[0], "upload");
  assert.ok(isNewName(uploaded?.[2]));
  assert.deepEqual(updated, [
    "update",
    { profile_picture_url: publicUrl(uploaded?.[2] as string) },
  ]);
  assert.deepEqual(removed, ["remove", "profile-pictures", [OLD]]);
  assert.deepEqual(rest, []);
  assert.deepEqual(await response.json(), {
    url: publicUrl(uploaded?.[2] as string),
  });
}

// A failed upload: nothing else happens, the old file stays.
{
  reset(publicUrl(OLD));
  state.uploadError = { message: "storage unavailable" };
  const response = await quietly(upload);
  assert.equal(response.status, 500);
  assert.deepEqual(
    state.steps.map(([step]) => step),
    ["upload"],
  );
}

// A failed profile update: the new file goes, the old one stays.
{
  reset(publicUrl(OLD));
  state.updateError = { message: "update refused" };
  const response = await quietly(upload);
  assert.equal(response.status, 500);
  const [uploaded, , removed] = state.steps;
  assert.deepEqual(removed, ["remove", "profile-pictures", [uploaded?.[2]]]);
  assert.equal(state.steps.length, 3);
}

// A stored value that is not the member's own upload is never removed:
// malformed, another member's file, another bucket, a Google picture.
for (const stored of [
  "not a url",
  "/storage/v1/object/public/profile-pictures/" + OLD,
  publicUrl(`${OTHER}_1700000000000.jpg`),
  `${HOST}/storage/v1/object/public/documents/${OLD}`,
  "https://lh3.googleusercontent.com/a/photo",
  null,
]) {
  reset(stored);
  const response = await upload();
  assert.equal(response.status, 200, String(stored));
  assert.deepEqual(
    state.steps.map(([step]) => step),
    ["upload", "update"],
    String(stored),
  );
}

// No profile: 404, nothing uploaded.
{
  reset(null, false);
  assert.equal((await upload()).status, 404);
  assert.deepEqual(state.steps, []);
}

// --- Remove: the profile first, then the member's own file ---
{
  reset(publicUrl(OLD));
  const response = await remove();
  assert.equal(response.status, 200);
  assert.deepEqual(state.steps, [
    ["update", { profile_picture_url: null }],
    ["remove", "profile-pictures", [OLD]],
  ]);

  reset("not a url");
  assert.equal((await remove()).status, 200);
  assert.deepEqual(state.steps, [["update", { profile_picture_url: null }]]);

  reset(publicUrl(OLD));
  state.updateError = { message: "update refused" };
  assert.equal((await quietly(() => remove())).status, 500);
  assert.deepEqual(state.steps, [["update", { profile_picture_url: null }]]);

  reset(publicUrl(OLD));
  assert.equal((await remove("moi")).status, 400);
  assert.deepEqual(state.steps, []);
}

console.log("profilePicture.test.ts: all assertions passed");
