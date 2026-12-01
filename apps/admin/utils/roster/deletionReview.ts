// utils/roster/deletionReview.ts
//
// What the bulk-deletion dialog tells the admin about the accounts they
// ticked under « Absents de la liste »: who is an administrator, whose name
// is still on the roster under another address (a member's second account),
// who signed in recently (probably still a member), who never signed in.
// Pure and unit-tested; `now` is passed in so the wording is stable in tests.

import { isAdminRole } from "@/utils/access";
import type { AbsentMember } from "@repo/domain/roster/types";

/** Signed in within this many days: the person is probably still using the account. */
export const RECENT_SIGN_IN_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

export const isAdminAccount = (account: Pick<AbsentMember, "role">) =>
  isAdminRole(account.role);

/**
 * The roster carries this account's name under another address: most likely
 * the second account of a current member, maybe the one they actually use.
 */
export const isSecondAddress = (
  account: Pick<AbsentMember, "sameNameOnRoster">,
) => account.sameNameOnRoster !== undefined;

/**
 * What « Tout sélectionner » ticks under « Absents de la liste »: every
 * account but one's own and the names still on the roster (a member's second
 * account, maybe the one they use: tick those one by one, after a look), up
 * to `max`.
 */
export function selectAllIds(
  accounts: readonly Pick<AbsentMember, "profileId" | "sameNameOnRoster">[],
  currentUserId: string | undefined,
  max: number,
): string[] {
  return accounts
    .filter(
      (account) =>
        account.profileId !== currentUserId && !isSecondAddress(account),
    )
    .slice(0, Math.max(0, max))
    .map((account) => account.profileId);
}

/** Where the roster still carries an absent account's name, in French. */
export function secondAddressNote(
  onRoster: NonNullable<AbsentMember["sameNameOnRoster"]>,
): string {
  return `Le tableau contient « ${onRoster.name} »${
    onRoster.email ? ` avec l’adresse ${onRoster.email}` : " sans adresse"
  } : sans doute un deuxième compte de cette personne.`;
}

export function signedInRecently(
  account: Pick<AbsentMember, "lastSignInAt">,
  now: Date,
): boolean {
  if (!account.lastSignInAt) return false;
  const at = new Date(account.lastSignInAt).getTime();
  if (Number.isNaN(at)) return false;
  return now.getTime() - at <= RECENT_SIGN_IN_DAYS * DAY_MS;
}

export interface DeletionReview {
  /**
   * Risky accounts first (administrators, then names still on the roster,
   * then recent sign-ins), then by name.
   */
  accounts: AbsentMember[];
  admins: AbsentMember[];
  secondAddresses: AbsentMember[];
  recent: AbsentMember[];
  /** Never signed in: invitation not accepted, or an account nobody used. */
  neverSignedIn: number;
}

const byName = (a: AbsentMember, b: AbsentMember) =>
  a.displayName.localeCompare(b.displayName, "fr") ||
  a.email.localeCompare(b.email, "fr");

export function reviewDeletion(
  accounts: readonly AbsentMember[],
  now: Date,
): DeletionReview {
  const rank = (account: AbsentMember) =>
    isAdminAccount(account)
      ? 0
      : isSecondAddress(account)
        ? 1
        : signedInRecently(account, now)
          ? 2
          : 3;
  const sorted = [...accounts].sort(
    (a, b) => rank(a) - rank(b) || byName(a, b),
  );
  return {
    accounts: sorted,
    admins: sorted.filter(isAdminAccount),
    secondAddresses: sorted.filter(isSecondAddress),
    recent: sorted.filter((account) => signedInRecently(account, now)),
    neverSignedIn: sorted.filter((account) => !account.lastSignInAt).length,
  };
}
