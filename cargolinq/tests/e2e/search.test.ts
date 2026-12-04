// End to end through Request and Response: the companies and search features composed by src/app/api.ts, over the
// seeded Ghana companies, on both databases, with the network blocked. It also checks that the copies the search
// feature keeps of the companies constants and collections stay equal to the real ones (rule R42 forbids a feature
// from importing another, so the copy is checked here).

import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApiDeps } from "../../src/app/api.ts";
import { accountsFeature } from "../../src/features/accounts/index.ts";
import { apiKeysFeature, createApiKey } from "../../src/features/api-keys/index.ts";
import { CARGO_TYPES as COMPANY_CARGO, REGIONS as COMPANY_REGIONS, VEHICLE_TYPES as COMPANY_VEHICLES } from "../../src/features/companies/domain.ts";
import { companiesFeature } from "../../src/features/companies/index.ts";
import { CARGO_TYPES, REGIONS, VEHICLE_TYPES } from "../../src/features/search/domain.ts";
import { DEMO_RULES } from "../../src/features/search/feature.ts";
import { aiEndpoint, searchEndpoint, searchFeature } from "../../src/features/search/index.ts";
import { COMPANIES_COPY, SERVICES_COPY, VEHICLES_COPY } from "../../src/features/search/testing.ts";
import { createApiHandler } from "../../src/lib/http.ts";
import type { FeatureModule } from "../../src/lib/feature.ts";
import type { Principal } from "../../src/lib/principal.ts";
import { runStrip } from "../../src/lib/strip.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../src/test-utils/ports.ts";
import type { DatabaseKind } from "../../src/test-utils/ports.ts";

const ALL: readonly FeatureModule[] = [accountsFeature, apiKeysFeature, companiesFeature, searchFeature];

async function setup(database: DatabaseKind) {
  const env = await makeTestPorts({ database, features: ALL, llmRules: DEMO_RULES });
  const handle = createApiHandler(buildApiDeps(ALL, async () => env.ports));
  const login = await env.ports.auth.verifyPassword("demo@example.com", "demo-password-123");
  if (!login.ok) throw new Error("the demo account is missing");
  const principal: Principal = { kind: "user", accountId: login.value.id, role: login.value.role };
  const created = await runStrip(createApiKey, env.ports, { principal, name: "e2e", expiresInDays: null });
  if (!created.ok) throw new Error("key creation failed");
  const bearer = { authorization: `Bearer ${created.value.key}` };
  return { ...env, handle, bearer, accountId: login.value.id };
}

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`e2e search [db ${database}]: ${name}`, () => body(database));
}

type Body = { data: { items: { name: string; tag: string; details: string }[]; total: number; notice: string | null; filters: Record<string, unknown> } };

test("e2e search: the constants and collections the search feature copies equal the companies feature's", () => {
  assert.deepEqual([...CARGO_TYPES], [...COMPANY_CARGO]);
  assert.deepEqual([...REGIONS], [...COMPANY_REGIONS]);
  assert.deepEqual([...VEHICLE_TYPES], [...COMPANY_VEHICLES]);
  assert.deepEqual(companiesFeature.collections, [COMPANIES_COPY, VEHICLES_COPY, SERVICES_COPY]);
});

matrix("a search over the seeded companies lists verified companies first, then the ones not on the platform", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const res = await handle(new Request("http://localhost/api/v1/search?cargo=tyres"), searchEndpoint);
    assert.equal(res.status, 200);
    const body = (await res.json()) as Body;
    const tags = body.data.items.map((c) => c.tag);
    assert.ok(body.data.items.some((c) => c.name === "Kumasi Tyre Movers"));
    assert.equal(body.data.items.some((c) => c.name === "Accra Swift Haulage"), false, "a verified company without tyres is left out");
    assert.equal(tags.filter((t) => t === "No account").length, 4, "every company not on the platform stays in, tagged");
    assert.equal(tags.indexOf("No account") > tags.lastIndexOf("Verified"), true, "verified companies come first");
    assert.equal(body.data.items.filter((c) => c.tag === "No account").every((c) => c.details === "unknown"), true);
  } finally {
    cleanup();
  }
});

matrix("an AI search with a demo phrase gives the same list as the manual search, and is saved with its tokens", async (database) => {
  const { handle, bearer, ports, accountId, cleanup } = await setup(database);
  try {
    const ai = await handle(new Request("http://localhost/api/v1/search/ai", { method: "POST", headers: { ...bearer, "content-type": "application/json" }, body: JSON.stringify({ text: "tyres to Kumasi" }) }), aiEndpoint);
    assert.equal(ai.status, 200);
    const aiBody = (await ai.json()) as Body;
    const manual = (await (await handle(new Request("http://localhost/api/v1/search?cargo=tyres&region=Ashanti"), searchEndpoint)).json()) as Body;
    assert.deepEqual(aiBody.data.items, manual.data.items);
    assert.equal(aiBody.data.notice, null);
    const rows = await ports.database.read("searches").findBy("accountId", accountId);
    assert.equal(rows.ok && rows.value.length, 1);
    if (rows.ok) {
      assert.equal(rows.value[0]!.kind, "ai");
      assert.ok(Number(rows.value[0]!.inputTokens) > 0);
    }
  } finally {
    cleanup();
  }
});

matrix("a visitor cannot use the AI search, and the manual search still works for them", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const ai = await handle(new Request("http://localhost/api/v1/search/ai", { method: "POST", body: JSON.stringify({ text: "tyres to Kumasi" }) }), aiEndpoint);
    assert.equal(ai.status, 401);
    const manual = await handle(new Request("http://localhost/api/v1/search"), searchEndpoint);
    assert.equal(manual.status, 200);
  } finally {
    cleanup();
  }
});

matrix("the name filter finds a company by part of its name in any letter case, and keeps the other filters", async (database) => {
  const { handle, cleanup } = await setup(database);
  try {
    const found = (await (await handle(new Request("http://localhost/api/v1/search?name=kumasi%20TYRE"), searchEndpoint)).json()) as Body;
    assert.deepEqual(found.data.items.map((c) => c.name), ["Kumasi Tyre Movers"]);
    assert.equal(found.data.filters.name, "kumasi TYRE");
    const all = (await (await handle(new Request("http://localhost/api/v1/search"), searchEndpoint)).json()) as Body;
    const word = (await (await handle(new Request("http://localhost/api/v1/search?name=TYRE"), searchEndpoint)).json()) as Body;
    assert.ok(word.data.total > 0 && word.data.total < all.data.total, "a word narrows the list");
    for (const c of word.data.items) assert.ok(c.name.toLowerCase().includes("tyre"));
    const narrowed = (await (await handle(new Request("http://localhost/api/v1/search?name=tyre&cargo=drugs"), searchEndpoint)).json()) as Body;
    assert.equal(narrowed.data.items.some((c) => c.name === "Kumasi Tyre Movers"), false, "the name and the other filters must both match");
  } finally {
    cleanup();
  }
});
