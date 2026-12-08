// The `search` parameter of GET /api/users: members whose e-mail or name
// contains the text, ignoring case. Matched in code on the rows already
// read, so the text never becomes part of a database filter; `%`, `_`, `*`,
// commas and parentheses are plain characters.

export interface SearchableProfile {
  email: string | null;
  display_name: string | null;
}

/** Whether `profile` matches `search`; an empty search matches everyone. */
export function matchesUserSearch(
  profile: SearchableProfile,
  search: string,
): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === "") return true;
  return [profile.email, profile.display_name].some((value) =>
    (value ?? "").toLowerCase().includes(needle),
  );
}
