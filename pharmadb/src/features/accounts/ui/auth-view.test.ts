import { test } from "node:test";
import assert from "node:assert/strict";
import { validateCredentials } from "../../../ports/auth.ts";
import { ACCOUNT_POINTS, AFTER_SIGN_IN, authText, EXAMPLE_KEY, NO_ACCOUNT_NEEDED, PASSWORD_MAX, PASSWORD_MIN, PASSWORD_RULE, revealLabel } from "./auth-view.ts";
import type { AuthMode } from "./auth-view.ts";

test("texts per mode", () => {
  const rows: [AuthMode, string, string, string, string][] = [
    ["login", "Log in", "Logging in…", "/signup", "current-password"],
    ["signup", "Create account", "Creating account…", "/login", "new-password"],
  ];
  for (const [mode, button, busy, other, ac] of rows) {
    const t = authText(mode);
    assert.equal(t.button, button);
    assert.equal(t.busy, busy);
    assert.equal(t.other.href, other);
    assert.equal(t.autocomplete, ac);
  }
  assert.equal(authText("login").other.lead, "New here?");
  assert.equal(authText("signup").other.lead, "Already have an account?");
});

test("the password rule matches the Auth port", () => {
  assert.equal(PASSWORD_RULE, "At least 10 characters.");
  const ok = (p: string) => validateCredentials("a@b.co", p).ok;
  assert.equal(ok("x".repeat(PASSWORD_MIN - 1)), false);
  assert.equal(ok("x".repeat(PASSWORD_MIN)), true);
  assert.equal(ok("x".repeat(PASSWORD_MAX)), true);
  assert.equal(ok("x".repeat(PASSWORD_MAX + 1)), false);
});

test("after sign in, the keys page; product checks need no account", () => {
  assert.equal(AFTER_SIGN_IN, "/keys");
  assert.equal(NO_ACCOUNT_NEEDED.href, "/check");
  assert.equal(revealLabel(false), "Show");
  assert.equal(revealLabel(true), "Hide");
  assert.match(EXAMPLE_KEY, /^sk_/);
});

test("no banned words and no reset link wording", () => {
  const all = [
    ...(["login", "signup"] as const).flatMap((m) => Object.values(authText(m)).flatMap((v) => (typeof v === "string" ? [v] : Object.values(v)))),
    ...ACCOUNT_POINTS.flatMap((p) => [p.title, p.text]),
    PASSWORD_RULE,
  ]
    .join(" ")
    .toLowerCase();
  for (const w of ["safe", "genuine", "authentic", "fake", "forgot"]) assert.equal(all.includes(w), false, w);
});
