// Run with: npx tsx app/auth/login/actions.test.ts
//
// The password sign-in (server action `login`): limited per IP address and
// per e-mail address before Supabase is asked. Past either limit the answer
// is the usual INVALID_CREDENTIALS and the password is not checked; when the
// limit can't be counted, the sign-in goes ahead. The sign-in itself, the
// request headers and the cache are fakes. Fake values only.
import { ERROR_CODES } from "@repo/domain/consts/errorMessages";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { limiter, resetFakes } from "../../../lib/testing/routeFakes";

const state = {
  ip: "203.0.113.7",
  signIns: [] as { email: string; password: string }[],
};
const fakes = {
  headers: async () => new Headers({ "x-real-ip": state.ip }),
  revalidatePath: () => {},
  signInMember: async (
    _client: unknown,
    credentials: { email: string; password: string },
  ) => {
    state.signIns.push(credentials);
    return { success: true };
  },
};
Object.assign(globalThis, { __loginFakes: fakes });

const fakeModule = (exports: (keyof typeof fakes)[]) =>
  "data:text/javascript," +
  encodeURIComponent(
    exports
      .map(
        (name) =>
          `export const ${name} = (...a) => globalThis.__loginFakes.${name}(...a);`,
      )
      .join("\n"),
  );
const FAKES: Record<string, string> = {
  "next/headers": fakeModule(["headers"]),
  "next/cache": fakeModule(["revalidatePath"]),
  "@/lib/memberSession": fakeModule(["signInMember"]),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    const fake = FAKES[specifier];
    return fake
      ? { url: fake, shortCircuit: true }
      : nextResolve(specifier, context);
  },
});
console.warn = () => {};

const { login } = await import("./actions");

function form(email: string, password = "pass-word-test") {
  const data = new FormData();
  data.append("email", email);
  data.append("password", password);
  return data;
}

// Allowed: Supabase is asked, counted per IP then per address.
resetFakes();
state.signIns.length = 0;
assert.deepEqual(await login(form("Member@Example.com")), { success: true });
assert.deepEqual(state.signIns, [
  { email: "Member@Example.com", password: "pass-word-test" },
]);
assert.deepEqual(
  limiter.calls.map((c) => [c.args.p_scope, c.args.p_max]),
  [
    ["login:ip", 20],
    ["login:email", 10],
  ],
);

// 10 per address in 10 minutes, from any IP and in any case: the 11th gets
// INVALID_CREDENTIALS without its password being checked.
resetFakes();
state.signIns.length = 0;
for (let i = 1; i <= 10; i += 1) {
  state.ip = `198.51.100.${i}`;
  assert.deepEqual(
    await login(form(i % 2 ? "member@example.com" : "MEMBER@example.com")),
    {
      success: true,
    },
  );
}
state.ip = "198.51.100.11";
assert.deepEqual(await login(form("member@example.com", "the-right-one")), {
  error: ERROR_CODES.INVALID_CREDENTIALS,
});
assert.equal(state.signIns.length, 10);
assert.ok(state.signIns.every((c) => c.password !== "the-right-one"));

// 20 per IP address in 10 minutes, whatever the addresses.
resetFakes();
state.signIns.length = 0;
state.ip = "203.0.113.7";
for (let i = 1; i <= 20; i += 1) {
  await login(form(`member${i}@example.com`));
}
assert.deepEqual(await login(form("member21@example.com")), {
  error: ERROR_CODES.INVALID_CREDENTIALS,
});
assert.equal(state.signIns.length, 20);

// The count can't be taken: the sign-in goes ahead.
for (const mode of ["missing-function", "unreachable", "no-key"] as const) {
  resetFakes();
  state.signIns.length = 0;
  limiter.mode = mode;
  assert.deepEqual(await login(form("member@example.com")), { success: true });
  assert.equal(state.signIns.length, 1, mode);
}

console.log("login action: ok");
