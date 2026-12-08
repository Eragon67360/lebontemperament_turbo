import { assertEquals } from "jsr:@std/assert@1.0.19";

import { sendOnce } from "./send-once.ts";

/** One recipient's `eta_arrival_sms_sent_at`, claimed like the database does. */
function recipient() {
  const state = { sentAt: null as string | null, messages: 0 };
  const steps = (send: () => Promise<boolean>) => ({
    claim: () => {
      if (state.sentAt !== null) return Promise.resolve(false);
      state.sentAt = "2026-12-08T09:00:00.000Z";
      return Promise.resolve(true);
    },
    send,
    release: () => {
      state.sentAt = null;
      return Promise.resolve();
    },
  });
  const deliver = () => {
    state.messages++;
    return Promise.resolve(true);
  };
  return { state, steps, deliver };
}

Deno.test("two overlapping runs send one message", async () => {
  const { state, steps, deliver } = recipient();
  // The first run is still sending when the second one starts.
  let finishFirst = () => {};
  const slow = () =>
    new Promise<boolean>((resolve) => {
      finishFirst = () => {
        state.messages++;
        resolve(true);
      };
    });
  const first = sendOnce(steps(slow));
  await Promise.resolve();
  assertEquals(await sendOnce(steps(deliver)), "already_claimed");
  finishFirst();
  assertEquals(await first, "sent");
  assertEquals(state.messages, 1);
});

Deno.test("a later run sends nothing once the message went out", async () => {
  const { state, steps, deliver } = recipient();
  assertEquals(await sendOnce(steps(deliver)), "sent");
  assertEquals(await sendOnce(steps(deliver)), "already_claimed");
  assertEquals(state.messages, 1);
});

Deno.test("nothing is sent when the claim cannot be written", async () => {
  let messages = 0;
  const outcome = await sendOnce({
    claim: () => Promise.reject(new Error("database unavailable")),
    send: () => {
      messages++;
      return Promise.resolve(true);
    },
    release: () => Promise.resolve(),
  });
  assertEquals(outcome, "claim_failed");
  assertEquals(messages, 0);
});

Deno.test(
  "a message that did not go out is retried by the next run",
  async () => {
    const { state, steps, deliver } = recipient();
    assertEquals(
      await sendOnce(steps(() => Promise.resolve(false))),
      "not_sent",
    );
    assertEquals(state.sentAt, null);
    assertEquals(
      await sendOnce(steps(() => Promise.reject(new Error("relay down")))),
      "not_sent",
    );
    assertEquals(state.sentAt, null);
    assertEquals(await sendOnce(steps(deliver)), "sent");
    assertEquals(state.messages, 1);
  },
);

Deno.test(
  "a claim that cannot be released stays: no second message",
  async () => {
    const outcome = await sendOnce({
      claim: () => Promise.resolve(true),
      send: () => Promise.resolve(false),
      release: () => Promise.reject(new Error("database unavailable")),
    });
    assertEquals(outcome, "not_sent");
  },
);
