// The « 5 minutes » message goes out at most once per recipient, even when
// two runs overlap (the cron job fires every minute; a slow run can still be
// working when the next one starts) or when a write fails.
//
// The recipient is claimed first (`eta_arrival_sms_sent_at` set only where it
// is still null, in one statement), the message is sent only by the run that
// got the claim, and the claim is given back when nothing went out, so the
// next run tries again. A run stopped between the claim and the send leaves
// the recipient claimed: no message rather than two.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

export type SendOnceOutcome =
  | "sent"
  /** Another run holds the claim or already sent the message. */
  | "already_claimed"
  /** The claim could not be written: nothing is sent this run. */
  | "claim_failed"
  /** Claimed, but neither a push nor an SMS went out: the claim is released. */
  | "not_sent";

export interface SendOnceSteps {
  /** true: this run holds the claim; false: someone else does; throws on a failed write. */
  claim: () => Promise<boolean>;
  /** Whether a push or an SMS went out. */
  send: () => Promise<boolean>;
  release: () => Promise<void>;
}

export async function sendOnce(steps: SendOnceSteps): Promise<SendOnceOutcome> {
  let claimed: boolean;
  try {
    claimed = await steps.claim();
  } catch (err) {
    console.error(
      "Arrival message not sent, the claim failed:",
      err instanceof Error ? err.message : err,
    );
    return "claim_failed";
  }
  if (!claimed) return "already_claimed";

  let sent = false;
  try {
    sent = await steps.send();
  } catch (err) {
    console.error(
      "Arrival message failed:",
      err instanceof Error ? err.message : err,
    );
  }
  if (sent) return "sent";

  try {
    await steps.release();
  } catch (err) {
    // Stays claimed: this recipient gets no « 5 minutes » message.
    console.error(
      "Arrival message claim not released:",
      err instanceof Error ? err.message : err,
    );
  }
  return "not_sent";
}

/** Claims the recipient's message; false when it is already claimed or sent. */
export async function claimArrivalMessage(
  admin: SupabaseClient,
  recipientId: string,
  claimedAt: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from("delivery_recipients")
    .update({ eta_arrival_sms_sent_at: claimedAt })
    .eq("id", recipientId)
    .is("eta_arrival_sms_sent_at", null)
    .select("id");
  if (error) throw new Error(error.message);
  return (data?.length ?? 0) > 0;
}

/** Gives back a claim made by this run (and only that one). */
export async function releaseArrivalMessage(
  admin: SupabaseClient,
  recipientId: string,
  claimedAt: string,
): Promise<void> {
  const { error } = await admin
    .from("delivery_recipients")
    .update({ eta_arrival_sms_sent_at: null })
    .eq("id", recipientId)
    .eq("eta_arrival_sms_sent_at", claimedAt);
  if (error) throw new Error(error.message);
}
