// End to end through Request and Response: `POST /logout` ends the session, removes the cookie and answers 303 to
// /login, on both databases, with the network blocked.

import assert from "node:assert/strict";
import { test } from "node:test";
import { accountsFeature } from "../../src/features/accounts/index.ts";
import { logoutResponse } from "../../src/features/accounts/logout.ts";
import { signIn } from "../../src/features/accounts/session.ts";
import { makeTestPorts, DATABASE_KINDS } from "../../src/test-utils/ports.ts";
import type { DatabaseKind } from "../../src/test-utils/ports.ts";
import { SESSION_COOKIE } from "../../src/shared/session.ts";

const post = (cookie?: string) => new Request("http://localhost/logout", { method: "POST", headers: cookie ? { cookie } : {} });

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`e2e [db ${database}]: ${name}`, () => body(database));
}

async function signedIn(database: DatabaseKind) {
  const env = await makeTestPorts({ database, features: [accountsFeature] });
  const outcome = await signIn(env.ports, "signup", { email: "logout@example.com", password: "a-long-password" });
  assert.ok(outcome.session, "sign up gives a session");
  return { env, token: outcome.session.token };
}

matrix("log out ends the session, removes the cookie and goes to /login", async (database) => {
  const { env, token } = await signedIn(database);
  assert.equal((await env.ports.auth.verifySession(token)).ok, true);

  const res = await logoutResponse(post(`other=1; ${SESSION_COOKIE}=${token}`), env.ports, true);

  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), "http://localhost/login");
  const cookie = res.headers.get("set-cookie") ?? "";
  assert.match(cookie, new RegExp(`^${SESSION_COOKIE}=;`));
  assert.match(cookie, /Max-Age=0/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);
  assert.equal((await env.ports.auth.verifySession(token)).ok, false, "the session is ended");
});

matrix("log out without a cookie still removes it and goes to /login", async (database) => {
  const { env, token } = await signedIn(database);
  const res = await logoutResponse(post(), env.ports, false);
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("location"), "http://localhost/login");
  assert.doesNotMatch(res.headers.get("set-cookie") ?? "", /Secure/, "no Secure flag on the local profile");
  assert.equal((await env.ports.auth.verifySession(token)).ok, true, "another session is untouched");
});

matrix("log out with an unknown token answers the same", async (database) => {
  const { env } = await signedIn(database);
  const res = await logoutResponse(post(`${SESSION_COOKIE}=not-a-token`), env.ports, true);
  assert.equal(res.status, 303);
  assert.match(res.headers.get("set-cookie") ?? "", /Max-Age=0/);
});
