import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiHandler } from "../../lib/http.ts";
import type { Allowance, ApiDeps, Rule } from "../../lib/http.ts";
import type { Principal } from "../../lib/principal.ts";
import { err, makeError, ok } from "../../lib/result.ts";
import { aiEndpoint, searchEndpoint } from "./api.ts";
import { DEMO_RULES } from "./feature.ts";
import { addSampleDirectory } from "./test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "./testing.ts";
import type { DatabaseKind } from "./testing.ts";

const user: Principal = { kind: "user", accountId: "a1", role: "user" };

async function setup(database: DatabaseKind) {
  const env = await makeTestPorts({ database, llmRules: DEMO_RULES });
  await addSampleDirectory(env.ports);
  const counters = new Map<string, number>();
  const deps: ApiDeps = {
    ports: async () => env.ports,
    authenticate: async (req) => (req.headers.get("authorization") === "Bearer good" ? ok(user) : err(makeError("unauthorized", "api.test", "", "no sign-in"))),
    limitsFor: async () => ok({ perMinute: 60, perMonth: 1000, features: [] }),
    usedThisMonth: async () => ok(0),
    record: async () => ok(undefined),
    checkLimit: async (k: string, rule: Rule, p) => {
      const n = (counters.get(k) ?? 0) + 1;
      counters.set(k, n);
      const a: Allowance = { allowed: n <= rule.limit, limit: rule.limit, remaining: rule.limit - n, resetAt: new Date(Date.parse(p.clock.now()) + 30_000).toISOString(), retryAfterSeconds: 30 };
      return ok(a);
    },
  };
  return { ...env, handle: createApiHandler(deps) };
}

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`search api [db ${database}]: ${name}`, () => body(database));
}

const get = (query: string) => new Request(`http://localhost/api/v1/search${query}`);
const post = (body: string, auth = true) =>
  new Request("http://localhost/api/v1/search/ai", { method: "POST", headers: { "content-type": "application/json", ...(auth ? { authorization: "Bearer good" } : {}) }, body });

type Body = { data: { items: { name: string }[]; total: number; filters: Record<string, unknown>; notice: string | null } };

matrix("the search is public, and filters narrow the list", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const all = (await (await handle(get(""), searchEndpoint)).json()) as Body;
    assert.equal(all.data.total, 4);
    const some = (await (await handle(get("?cargo=drugs&region=Central"), searchEndpoint)).json()) as Body;
    assert.deepEqual(some.data.items.map((c) => c.name), ["Medi Route", "Cape Coast Carriers"]);
    assert.deepEqual(some.data.filters, { name: null, cargo: "drugs", vehicle: null, minKg: null, region: "Central" });
  } finally {
    cleanup();
  }
});

matrix("a public search is not saved, because it has no account", async (database) => {
  const { handle, ports, cleanup } = await setup(database);
  try {
    await handle(get("?cargo=food"), searchEndpoint);
    const rows = await ports.database.read("searches").list();
    assert.equal(rows.ok && rows.value.items.length, 0);
  } finally {
    cleanup();
  }
});

matrix("a bad filter, a bad limit or a bad cursor is a 400 in the standard error shape", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    for (const query of ["?cargo=weapons", "?minKg=abc", "?limit=0", "?limit=abc", "?cursor=zzz"]) {
      const res = await handle(get(query), searchEndpoint);
      assert.equal(res.status, 400, query);
      const body = (await res.json()) as { error: { code: string; request_id: string } };
      assert.equal(body.error.code, "validation");
      assert.match(body.error.request_id, /^strip-/);
    }
  } finally {
    cleanup();
  }
});

matrix("the AI search needs a sign-in", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const res = await handle(post(JSON.stringify({ text: "tyres to Kumasi" }), false), aiEndpoint);
    assert.equal(res.status, 401);
  } finally {
    cleanup();
  }
});

matrix("a signed-in AI search turns a demo phrase into filters, and the same list as the manual search", async (database) => {
  const { handle, ports, cleanup } = await setup(database);
  try {
    const res = await handle(post(JSON.stringify({ text: "40 boxes of Tyres to Kumasi" })), aiEndpoint);
    assert.equal(res.status, 200);
    const ai = (await res.json()) as Body;
    const manual = (await (await handle(get("?cargo=tyres&region=Ashanti"), searchEndpoint)).json()) as Body;
    assert.deepEqual(ai.data.items, manual.data.items);
    assert.deepEqual(ai.data.filters, { name: null, cargo: "tyres", vehicle: null, minKg: null, region: "Ashanti" });
    assert.equal(ai.data.notice, null);
    const rows = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(rows.ok && rows.value[0]?.kind, "ai");
  } finally {
    cleanup();
  }
});

matrix("a phrase the demo does not know gives the full list and the AI-off notice, with status 200", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const res = await handle(post(JSON.stringify({ text: "something nobody planned for" })), aiEndpoint);
    assert.equal(res.status, 200);
    const body = (await res.json()) as Body;
    assert.equal(body.data.notice, "AI is off, use the filters");
    assert.equal(body.data.total, 4);
  } finally {
    cleanup();
  }
});

matrix("a body that is not JSON, or has no text, is a 400", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    for (const body of ["not json", "{}", JSON.stringify({ text: 5 }), JSON.stringify({ text: "" })]) {
      const res = await handle(post(body), aiEndpoint);
      assert.equal(res.status, 400, body);
    }
  } finally {
    cleanup();
  }
});

test("search api: the three demo phrases give the three filter sets", async () => {
  const { handle, cleanup } = await setup("memory");
  try {
    const cases: Array<[string, Record<string, unknown>]> = [
      ["tyres to Kumasi", { name: null, cargo: "tyres", vehicle: null, minKg: null, region: "Ashanti" }],
      ["medicine to Tamale", { name: null, cargo: "drugs", vehicle: null, minKg: null, region: "Northern" }],
      ["frozen food in Accra", { name: null, cargo: "food", vehicle: null, minKg: null, region: "Greater Accra" }],
    ];
    for (const [text, filters] of cases) {
      const body = (await (await handle(post(JSON.stringify({ text })), aiEndpoint)).json()) as Body;
      assert.deepEqual(body.data.filters, filters, text);
    }
  } finally {
    cleanup();
  }
});

matrix("the name filter narrows the list, ignores letter case and returns the name in the filters", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const found = (await (await handle(get("?name=medi%20ROUTE"), searchEndpoint)).json()) as Body;
    assert.deepEqual(found.data.items.map((c) => c.name), ["Medi Route"]);
    assert.equal(found.data.filters.name, "medi ROUTE");
    const none = (await (await handle(get("?name=zzzz"), searchEndpoint)).json()) as Body;
    assert.equal(none.data.total, 0);
    const narrowed = (await (await handle(get("?name=carriers&cargo=drugs&region=Central"), searchEndpoint)).json()) as Body;
    assert.deepEqual(narrowed.data.items.map((c) => c.name), ["Cape Coast Carriers"]);
  } finally {
    cleanup();
  }
});

matrix("a name of 101 characters is refused and the answer does not repeat it", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const typed = "x".repeat(101);
    const res = await handle(get(`?name=${typed}`), searchEndpoint);
    assert.equal(res.status, 400);
    assert.equal((await res.text()).includes(typed), false);
  } finally {
    cleanup();
  }
});
