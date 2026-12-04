// End to end through Request and Response: the products endpoints composed with the platform features by
// src/app/api.ts, on both databases. No network is used: every adapter is local or in memory.

import assert from "node:assert/strict";
import { test } from "node:test";
import { buildApiDeps } from "../../src/app/api.ts";
import { accountsFeature } from "../../src/features/accounts/index.ts";
import { apiKeysFeature, createApiKey } from "../../src/features/api-keys/index.ts";
import { billingFeature } from "../../src/features/billing/index.ts";
import { lookupEndpoint, productsFeature, searchEndpoint } from "../../src/features/products/index.ts";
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
  const created = await runStrip(createApiKey, env.ports, { principal, name: "products e2e", expiresInDays: null });
  if (!created.ok) throw new Error(`key creation failed: ${created.error.kind}`);
  const headers = { authorization: `Bearer ${created.value.key}` };
  const lookup = (country: string, regNo: string, withKey = true) =>
    handle(
      new Request(`http://localhost/api/v1/products/${encodeURIComponent(country)}/${encodeURIComponent(regNo)}`, { headers: withKey ? headers : {} }),
      lookupEndpoint,
    );
  const search = (query: string, withKey = true) =>
    handle(new Request(`http://localhost/api/v1/search?${query}`, { headers: withKey ? headers : {} }), searchEndpoint);
  const used = async () => {
    const r = await runStrip(month, env.ports, { principal });
    if (!r.ok) throw new Error("usage failed");
    return r.value.total;
  };
  return { ...env, lookup, search, used };
}

type Body<T> = { data: T };
type Hit = { id: string; country: string; matchedOn: string };

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`products e2e [db ${database}]: ${name}`, () => body(database));
}

matrix("the seed makes test products searchable, and a lookup is metered", async (database) => {
  const env = await setup(database);
  try {
    const res = await env.lookup("NG", "A4-1001");
    assert.equal(res.status, 200);
    const body = (await res.json()) as Body<{ result: string; product: { name: string; source: string; sourceUrl: string; tlsVerified: boolean } }>;
    assert.equal(body.data.result, "found");
    assert.equal(body.data.product.name, "Paracetamol Tablets 500mg");
    assert.equal(body.data.product.source, "nafdac");
    assert.equal(body.data.product.tlsVerified, true);
    assert.match(res.headers.get("x-request-id") ?? "", /^strip-/);
    assert.equal(res.headers.get("ratelimit-limit"), "60");
    assert.equal(await env.used(), 1);
  } finally {
    env.cleanup();
  }
});

matrix("a Ghana number with a slash in it can be looked up, and it is marked not verified", async (database) => {
  const env = await setup(database);
  try {
    const res = await env.lookup("gh", "FDA/DR 23-0101");
    assert.equal(res.status, 200);
    const body = (await res.json()) as Body<{ result: string; product: { country: string; tlsVerified: boolean } }>;
    assert.equal(body.data.result, "found");
    assert.equal(body.data.product.country, "GH");
    assert.equal(body.data.product.tlsVerified, false);
  } finally {
    env.cleanup();
  }
});

matrix("a number we do not hold is a 200 with not_found and never says safe or fake", async (database) => {
  const env = await setup(database);
  try {
    const res = await env.lookup("NG", "ZZ-9999");
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.match(text, /"result":"not_found"/);
    assert.doesNotMatch(text, /\b(safe|fake)\b/i);
  } finally {
    env.cleanup();
  }
});

matrix("search forgives a spelling mistake, per country", async (database) => {
  const env = await setup(database);
  try {
    const ng = (await (await env.search("q=paracetmol&country=NG")).json()) as Body<{ results: Hit[] }>;
    assert.deepEqual(ng.data.results.map((h) => h.id), ["ng-a41001"]);
    const gh = (await (await env.search("q=paracetmol&country=GH")).json()) as Body<{ results: Hit[] }>;
    assert.deepEqual(gh.data.results.map((h) => h.id), ["gh-fdadr230101"]);
    const alias = (await (await env.search("q=acetaminophen&country=NG")).json()) as Body<{ results: Hit[] }>;
    assert.equal(alias.data.results[0]?.matchedOn, "alias");
  } finally {
    env.cleanup();
  }
});

matrix("search without a country, or with a bad one, is a 400", async (database) => {
  const env = await setup(database);
  try {
    for (const query of ["q=paracetamol", "q=paracetamol&country=KE", "q=&country=NG", "country=NG"]) {
      const res = await env.search(query);
      assert.equal(res.status, 400, query);
      const body = (await res.json()) as { error: { code: string } };
      assert.equal(body.error.code, "validation", query);
    }
  } finally {
    env.cleanup();
  }
});

matrix("a request without a key is refused and nothing is returned", async (database) => {
  const env = await setup(database);
  try {
    const a = await env.lookup("NG", "A4-1001", false);
    const b = await env.search("q=paracetamol&country=NG", false);
    assert.equal(a.status, 401);
    assert.equal(b.status, 401);
    assert.doesNotMatch(await a.text(), /Paracetamol/);
  } finally {
    env.cleanup();
  }
});

matrix("the seed can run twice, and it refuses to run in prod", async (database) => {
  const env = await setup(database);
  try {
    const again = await productsFeature.seed?.(env.ports);
    assert.equal(again?.ok, true);
    const ng = await env.ports.database.read("products").findBy("country", "NG");
    assert.equal(ng.ok && ng.value.length, 15);
    const prod = await productsFeature.seed?.({ ...env.ports, env: "prod" });
    assert.equal(prod?.ok, false);
    assert.equal(prod && !prod.ok && prod.error.kind, "forbidden");
  } finally {
    env.cleanup();
  }
});
