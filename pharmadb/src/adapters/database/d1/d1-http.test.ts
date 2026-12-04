// The d1 adapter over the HTTP binding, against a stand-in for the D1 API built on the node:sqlite double.
// The whole database contract runs through it, so the HTTP binding behaves like the Worker binding for the adapter.

import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixedClock } from "../../clock/fixed/index.ts";
import { runDatabaseContract } from "../contract.test.ts";
import { createD1Double } from "./d1-double.ts";
import type { D1Param } from "./d1-types.ts";
import { createD1Http } from "./d1-http.ts";
import { createD1Database } from "./index.ts";

type Body = { sql?: string; params?: D1Param[]; batch?: { sql: string; params: D1Param[] }[] };

/** A stand-in for the D1 query endpoint: runs the SQL on a double and answers in the API's shape. */
function fakeApi(options: { failFirst?: number; status?: number } = {}) {
  const double = createD1Double();
  let failures = options.failFirst ?? 0;
  const seen: { auth: string | null; url: string }[] = [];
  const fetch: typeof globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ auth: new Headers(init?.headers).get("authorization"), url: String(url) });
    if (failures > 0) {
      failures--;
      return new Response("busy", { status: options.status ?? 503 });
    }
    const body = JSON.parse(String(init?.body)) as Body;
    try {
      const list = body.batch ?? [{ sql: body.sql ?? "", params: body.params ?? [] }];
      const stmts = list.map((s) => double.prepare(s.sql).bind(...s.params));
      const results = body.batch ? await double.batch(stmts) : [await stmts[0]!.all()];
      return Response.json({ success: true, errors: [], result: results });
    } catch (thrown) {
      const message = (thrown instanceof Error ? thrown.message : String(thrown)).replace(/^D1_ERROR: /, "");
      return Response.json({ success: false, errors: [{ code: 7500, message }], result: [] }, { status: 400 });
    }
  }) as typeof globalThis.fetch;
  return { fetch, seen };
}

runDatabaseContract("database/d1 over http", () => {
  const clock = createFixedClock();
  const binding = createD1Http({ accountId: "acc", databaseId: "db", token: "secret-token", fetch: fakeApi().fetch, backoffMs: () => 0 });
  return { db: createD1Database({ clock, binding }), clock };
});

test("d1 over http: the token goes in the Authorization header and the URL names the account and database", async () => {
  const api = fakeApi();
  const binding = createD1Http({ accountId: "acc 1", databaseId: "db1", token: "secret-token", fetch: api.fetch, backoffMs: () => 0 });
  await binding.prepare("SELECT 1 AS one").first();
  assert.equal(api.seen[0]?.auth, "Bearer secret-token");
  assert.equal(api.seen[0]?.url, "https://api.cloudflare.com/client/v4/accounts/acc%201/d1/database/db1/query");
});

test("d1 over http: 503 and 429 are retried, then it works", async () => {
  for (const status of [503, 429]) {
    const api = fakeApi({ failFirst: 2, status });
    const binding = createD1Http({ accountId: "a", databaseId: "d", token: "t", fetch: api.fetch, backoffMs: () => 0 });
    const row = await binding.prepare("SELECT 2 AS two").first<{ two: number }>();
    assert.equal(row?.two, 2);
    assert.equal(binding.requests, 3);
  }
});

test("d1 over http: after 3 retries it is a network error, without the token in the message", async () => {
  const api = fakeApi({ failFirst: 10 });
  const db = createD1Database({ clock: createFixedClock(), binding: createD1Http({ accountId: "a", databaseId: "d", token: "secret-token", fetch: api.fetch, backoffMs: () => 0 }) });
  const r = await db.health();
  assert.equal(!r.ok && r.error.kind, "network");
  assert.ok(!r.ok && !r.error.message.includes("secret-token"));
});

test("d1 over http: a constraint error from the API maps to conflict", async () => {
  const api = fakeApi();
  const binding = createD1Http({ accountId: "a", databaseId: "d", token: "t", fetch: api.fetch, backoffMs: () => 0 });
  const db = createD1Database({ clock: createFixedClock(), binding });
  assert.equal((await db.migrate([{ name: "things", fields: { code: { type: "string", unique: true } } }])).ok, true);
  assert.equal((await db.write("things").create({ id: "a", code: "x" })).ok, true);
  const dup = await db.write("things").create({ id: "b", code: "x" });
  assert.equal(!dup.ok && dup.error.kind, "conflict");
});
