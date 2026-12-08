// Run with: npx tsx lib/siteDocuments.test.ts
//
// « Documents de l'association » (GET /api/documents): when the tables
// can't be read, the lists hard-coded before stand in. Members get all of
// them; visitors only the public entries, never the titles of the
// members-only ones. The Supabase client is a fake.
import type { Database } from "@repo/domain/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { legacyCollections, listDocumentCollections } from "./siteDocuments";

console.warn = () => {};

/** A client whose two table reads fail (a database hiccup). */
const failing = {
  from: () => ({
    select: () => {
      const failed = Promise.resolve({
        data: null,
        error: { message: "unavailable" },
      });
      return {
        order: () => failed,
        eq: () => failed,
      };
    },
  }),
} as unknown as SupabaseClient<Database>;

const legacy = legacyCollections();
const membersOnly = legacy
  .flatMap((c) => c.documents)
  .filter((d) => d.visibility === "members");
assert.ok(membersOnly.length > 0, "the legacy lists hold members' entries");

// A member: every legacy list, as before.
{
  const { collections, source } = await listDocumentCollections(failing, {
    member: true,
  });
  assert.equal(source, "legacy");
  assert.deepEqual(collections, legacy);
}

// A visitor: public entries only, and no collection left empty.
{
  const { collections, source } = await listDocumentCollections(failing, {
    member: false,
  });
  assert.equal(source, "legacy");
  const documents = collections.flatMap((c) => c.documents);
  assert.ok(documents.length > 0);
  assert.ok(documents.every((d) => d.visibility === "public"));
  assert.ok(collections.every((c) => c.documents.length > 0));
  const titles = JSON.stringify(collections);
  for (const entry of membersOnly) {
    assert.ok(!titles.includes(entry.href), entry.title);
  }
}

console.log("siteDocuments: ok");
