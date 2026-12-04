import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiHandler } from "../../lib/http.ts";
import type { Allowance, ApiDeps, Rule } from "../../lib/http.ts";
import { err, makeError, ok } from "../../lib/result.ts";
import { getEndpoint, listEndpoint } from "./api.ts";
import { DATABASE_KINDS, makeSeededTestPorts } from "./testing.ts";
import type { DatabaseKind } from "./testing.ts";

async function setup(database: DatabaseKind) {
  const env = await makeSeededTestPorts({ database });
  const counters = new Map<string, number>();
  const recorded: { endpoint: string; status: number }[] = [];
  const deps: ApiDeps = {
    ports: async () => env.ports,
    authenticate: async () => err(makeError("unauthorized", "api.test", "", "no sign-in is needed here")),
    limitsFor: async () => ok({ perMinute: 60, perMonth: 1000, features: [] }),
    usedThisMonth: async () => ok(0),
    record: async (e) => {
      recorded.push({ endpoint: e.endpoint, status: e.status });
      return ok(undefined);
    },
    checkLimit: async (k: string, rule: Rule, p) => {
      const n = (counters.get(k) ?? 0) + 1;
      counters.set(k, n);
      const a: Allowance = { allowed: n <= rule.limit, limit: rule.limit, remaining: rule.limit - n, resetAt: new Date(Date.parse(p.clock.now()) + 30_000).toISOString(), retryAfterSeconds: 30 };
      return ok(a);
    },
  };
  return { ...env, handle: createApiHandler(deps), recorded };
}

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`companies api [db ${database}]: ${name}`, () => body(database));
}

const get = (path: string) => new Request(`http://localhost${path}`);

matrix("the list is public and gives a page of cards, verified first", async (database) => {
  const { handle, cleanup, recorded } = await setup(database);
  try {
    const res = await handle(get("/api/v1/companies"), listEndpoint);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { data: { items: { name: string; tag: string }[]; nextCursor: string | null; total: number } };
    assert.equal(body.data.total, 12);
    assert.equal(body.data.items.length, 12);
    assert.equal(body.data.items[0]!.tag, "Verified");
    assert.equal(body.data.items[11]!.tag, "No account");
    assert.deepEqual(recorded.map((r) => [r.endpoint, r.status]), [["companies.list", 200]]);
  } finally {
    cleanup();
  }
});

matrix("paging works through the query string", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const first = (await (await handle(get("/api/v1/companies?limit=5"), listEndpoint)).json()) as { data: { items: unknown[]; nextCursor: string } };
    assert.equal(first.data.items.length, 5);
    assert.equal(first.data.nextCursor, "5");
    const second = (await (await handle(get("/api/v1/companies?limit=5&cursor=10"), listEndpoint)).json()) as { data: { items: unknown[]; nextCursor: string | null } };
    assert.equal(second.data.items.length, 2);
    assert.equal(second.data.nextCursor, null);
  } finally {
    cleanup();
  }
});

matrix("a bad cursor or limit is a 400 in the standard error shape", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    for (const query of ["cursor=abc", "limit=0", "limit=abc", "limit=500"]) {
      const res = await handle(get(`/api/v1/companies?${query}`), listEndpoint);
      assert.equal(res.status, 400, query);
      const body = (await res.json()) as { error: { code: string; request_id: string } };
      assert.equal(body.error.code, "validation");
      assert.match(body.error.request_id, /^strip-/);
    }
  } finally {
    cleanup();
  }
});

matrix("one company is public, and a company not on the platform shows its source and no price rule", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const verified = (await (await handle(get("/api/v1/companies/seed-c01"), getEndpoint)).json()) as { data: { name: string; tag: string; services: { priceRule: string }[] } };
    assert.equal(verified.data.name, "Accra Swift Haulage");
    assert.equal(verified.data.tag, "Verified");
    assert.ok(verified.data.services[0]!.priceRule.length > 0);
    const other = (await (await handle(get("/api/v1/companies/seed-c09"), getEndpoint)).json()) as { data: { tag: string; services: unknown[]; source: { name: string } } };
    assert.equal(other.data.tag, "No account");
    assert.deepEqual(other.data.services, []);
    assert.equal(other.data.source.name, "Example Ghana Directory");
  } finally {
    cleanup();
  }
});

matrix("an unknown company is a 404, and a path with a bad escape is a 404 and not a crash", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const missing = await handle(get("/api/v1/companies/nope"), getEndpoint);
    assert.equal(missing.status, 404);
    const body = (await missing.json()) as { error: { code: string; message: string } };
    assert.equal(body.error.code, "not_found");
    assert.equal(body.error.message, "We could not find that company.");
    const odd = await handle(get("/api/v1/companies/%E0%A4%A"), getEndpoint);
    assert.equal(odd.status, 404);
  } finally {
    cleanup();
  }
});

matrix("the answer never carries an account id or a seed marker", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const list = await (await handle(get("/api/v1/companies"), listEndpoint)).text();
    const one = await (await handle(get("/api/v1/companies/seed-c01"), getEndpoint)).text();
    for (const text of [list, one]) {
      assert.equal(text.includes("accountId"), false);
      assert.equal(text.includes("seed-account"), false);
    }
  } finally {
    cleanup();
  }
});
