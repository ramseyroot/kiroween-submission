// End to end through Request and Response: the public search used by the check page. No API key is needed, the
// pipeline limits each IP address, and nothing is counted in an account's usage. Both databases, no network.

import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApiDeps } from "../../src/app/api.ts";
import { accountsFeature } from "../../src/features/accounts/index.ts";
import { apiKeysFeature } from "../../src/features/api-keys/index.ts";
import { billingFeature } from "../../src/features/billing/index.ts";
import { productsFeature, publicSearchEndpoint, searchEndpoint } from "../../src/features/products/index.ts";
import { usageFeature, month } from "../../src/features/usage/index.ts";
import { createApiHandler } from "../../src/lib/http.ts";
import type { FeatureModule } from "../../src/lib/feature.ts";
import type { Principal } from "../../src/lib/principal.ts";
import { runStrip } from "../../src/lib/strip.ts";
import { makeTestPorts, DATABASE_KINDS } from "../../src/test-utils/ports.ts";
import type { DatabaseKind } from "../../src/test-utils/ports.ts";

const ALL: readonly FeatureModule[] = [accountsFeature, apiKeysFeature, billingFeature, usageFeature, productsFeature];

async function setup(database: DatabaseKind) {
  const env = await makeTestPorts({ database, features: ALL });
  const handle = createApiHandler(buildApiDeps(ALL, async () => env.ports));
  const login = await env.ports.auth.verifyPassword("demo@example.com", "demo-password-123");
  if (!login.ok) throw new Error("the demo account is missing");
  const principal: Principal = { kind: "user", accountId: login.value.id, role: login.value.role };
  const publicSearch = (query: string, ip = "203.0.113.5") =>
    handle(new Request(`http://localhost/api/v1/public/search?${query}`, { headers: { "x-forwarded-for": ip } }), publicSearchEndpoint);
  const keySearch = (query: string) => handle(new Request(`http://localhost/api/v1/search?${query}`), searchEndpoint);
  const used = async () => {
    const r = await runStrip(month, env.ports, { principal });
    if (!r.ok) throw new Error("usage failed");
    return r.value.total;
  };
  return { ...env, publicSearch, keySearch, used };
}

type Hits = { data: { results: { id: string; matchedOn: string }[] } };

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`products public e2e [db ${database}]: ${name}`, () => body(database));
}

matrix("a search needs no key, forgives a spelling mistake, and keeps the countries apart", async (database) => {
  const env = await setup(database);
  try {
    const ng = await env.publicSearch("country=NG&q=paracetmol");
    assert.equal(ng.status, 200);
    assert.deepEqual(((await ng.json()) as Hits).data.results.map((r) => r.id), ["ng-a41001"]);
    const gh = (await (await env.publicSearch("country=GH&q=acetaminophen")).json()) as Hits;
    assert.deepEqual(gh.data.results.map((r) => [r.id, r.matchedOn]), [["gh-fdadr230101", "alias"]]);
  } finally {
    env.cleanup();
  }
});

matrix("the key-protected search still needs a key", async (database) => {
  const env = await setup(database);
  try {
    assert.equal((await env.keySearch("country=NG&q=paracetamol")).status, 401);
  } finally {
    env.cleanup();
  }
});

matrix("a missing or unknown country is a 400 with the API's message", async (database) => {
  const env = await setup(database);
  try {
    for (const query of ["q=paracetamol", "country=KE&q=paracetamol", "country=NG&q="]) {
      const res = await env.publicSearch(query);
      assert.equal(res.status, 400, query);
      const body = (await res.json()) as { error: { code: string; message: string } };
      assert.equal(body.error.code, "validation");
    }
    const missing = (await (await env.publicSearch("q=paracetamol")).json()) as { error: { message: string } };
    assert.equal(missing.error.message, "Choose a country: NG, GH.");
  } finally {
    env.cleanup();
  }
});

matrix("one IP address gets 20 searches a minute, then 429 with a retry time, and another address is not affected", async (database) => {
  const env = await setup(database);
  try {
    for (let i = 0; i < 20; i++) assert.equal((await env.publicSearch("country=NG&q=zinc", "198.51.100.1")).status, 200, `request ${i + 1}`);
    const limited = await env.publicSearch("country=NG&q=zinc", "198.51.100.1");
    assert.equal(limited.status, 429);
    assert.match(limited.headers.get("retry-after") ?? "", /^\d+$/);
    assert.equal((await env.publicSearch("country=NG&q=zinc", "198.51.100.2")).status, 200);
  } finally {
    env.cleanup();
  }
});

matrix("a public search is not counted in any account's usage", async (database) => {
  const env = await setup(database);
  try {
    await env.publicSearch("country=NG&q=paracetamol");
    await env.publicSearch("country=GH&q=panadol");
    assert.equal(await env.used(), 0);
  } finally {
    env.cleanup();
  }
});
