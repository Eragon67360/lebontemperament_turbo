// Run with: npx tsx --tsconfig tsconfig.test.json lib/storySlug.test.ts
//
// Concert story addresses (/concerts/<slug>): which slugs can be a story's,
// and what the link-preview card route answers. A slug no story can have,
// or that no story has, is a 404 (never a rendered and cached image); a
// story that can't be read gets the brand card. The card helpers and the
// story read are fakes: no database, no rendering.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { isStorySlug, STORY_SLUG_PATTERN } from "./storySlug";

// Slugs the admin writes, and the ones imported from projects.json.
for (const slug of [
  "voyage-opera",
  "camino-latino",
  "deambulation-nocturne-rohan",
  "enchantements",
  "concert-de-noel-2024",
  "a",
  "x".repeat(120),
]) {
  assert.ok(isStorySlug(slug), slug);
}
// Anything else.
for (const slug of [
  "",
  "x".repeat(121),
  "Voyage-Opera",
  "concert de noël",
  "noël",
  "a/b",
  "a.png",
  "a%20b",
  "a_b",
  null,
  undefined,
  42,
]) {
  assert.ok(!isStorySlug(slug), String(slug));
}
assert.equal(STORY_SLUG_PATTERN.source, "^[a-z0-9-]{1,120}$");

// --- The card route, with fake card helpers and story read ---

type Lookup =
  | { status: "found"; story: { title: string } }
  | { status: "missing" }
  | { status: "unavailable" };
const state: { lookup: Lookup; reads: string[] } = {
  lookup: { status: "missing" },
  reads: [],
};
const fakes = {
  fetchStory: async (slug: string) => {
    state.reads.push(slug);
    return state.lookup;
  },
  storyImage: (story: { title: string }, path: string) =>
    `story:${story.title}:${path}`,
  brandImage: () => "brand",
};
Object.assign(globalThis, { __storySlugFakes: fakes });

const fakeModule = (source: string) =>
  "data:text/javascript," + encodeURIComponent(source);
const FAKES: Record<string, string> = {
  "@/lib/og/data": fakeModule(
    "export const fetchStory = (...a) => globalThis.__storySlugFakes.fetchStory(...a);",
  ),
  "@/lib/og/cards": fakeModule(
    [
      "export const storyImage = (...a) => globalThis.__storySlugFakes.storyImage(...a);",
      "export const brandImage = (...a) => globalThis.__storySlugFakes.brandImage(...a);",
      "export const OG_SIZE = { width: 1200, height: 630 };",
      'export const OG_CONTENT_TYPE = "image/png";',
    ].join("\n"),
  ),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    const fake = FAKES[specifier];
    return fake
      ? { url: fake, shortCircuit: true }
      : nextResolve(specifier, context);
  },
});

const { default: Image } =
  await import("../app/concerts/[slug]/opengraph-image");

/** What the route answers for `slug`: its image, or "404". */
async function card(slug: string): Promise<unknown> {
  try {
    return await Image({ params: Promise.resolve({ slug }) });
  } catch (error) {
    const digest = (error as { digest?: unknown }).digest;
    if (digest === "NEXT_HTTP_ERROR_FALLBACK;404") return "404";
    throw error;
  }
}

// A slug no story can have: 404, nothing read.
state.reads.length = 0;
assert.equal(await card("Not A Slug"), "404");
assert.equal(await card("x".repeat(121)), "404");
assert.deepEqual(state.reads, []);

// A slug no story has: 404 (before, the brand card with status 200).
state.lookup = { status: "missing" };
assert.equal(await card("ce-concert-n-existe-pas"), "404");
assert.deepEqual(state.reads, ["ce-concert-n-existe-pas"]);

// A real story: its own card.
state.lookup = { status: "found", story: { title: "Voyage en Opéras" } };
assert.equal(
  await card("voyage-opera"),
  "story:Voyage en Opéras:/concerts/voyage-opera",
);

// The story can't be read for now: the brand card, not a 404.
state.lookup = { status: "unavailable" };
assert.equal(await card("voyage-opera"), "brand");

console.log("storySlug: ok");
