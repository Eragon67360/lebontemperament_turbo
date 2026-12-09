import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";

import { fetchWithTimeout, isTimeout } from "./fetchWithTimeout.ts";

/** A server that never answers: settles only when the signal aborts. */
const stalled: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    const signal = init?.signal;
    if (!signal) return;
    if (signal.aborted) return reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason));
  });

Deno.test(
  "a call that never answers is given up after the deadline",
  async () => {
    const started = Date.now();
    const err = await assertRejects(() =>
      fetchWithTimeout(30, "https://example.com/", {}, stalled),
    );
    assert(isTimeout(err));
    assert(Date.now() - started < 2000);
  },
);

Deno.test(
  "an answer in time is returned as is, with the request's options",
  async () => {
    let seen: RequestInit | undefined;
    const quick: typeof fetch = (_input, init) => {
      seen = init;
      return Promise.resolve(new Response("ok", { status: 201 }));
    };
    const res = await fetchWithTimeout(
      5000,
      "https://example.com/",
      { method: "POST", body: "x" },
      quick,
    );
    assertEquals(res.status, 201);
    assertEquals(await res.text(), "ok");
    assertEquals(seen?.method, "POST");
    assertEquals(seen?.body, "x");
    assert(seen?.signal instanceof AbortSignal);
  },
);

Deno.test("the caller's own signal still aborts the call", async () => {
  const controller = new AbortController();
  const pending = fetchWithTimeout(
    5000,
    "https://example.com/",
    { signal: controller.signal },
    stalled,
  );
  controller.abort(new Error("stopped by the caller"));
  const err = await assertRejects(() => pending);
  assert(!isTimeout(err));
  assertEquals((err as Error).message, "stopped by the caller");
});

Deno.test("isTimeout tells a deadline from another failure", () => {
  assert(!isTimeout(new TypeError("connection refused")));
  assert(!isTimeout(new DOMException("aborted", "AbortError")));
  assert(isTimeout(new DOMException("timed out", "TimeoutError")));
});
