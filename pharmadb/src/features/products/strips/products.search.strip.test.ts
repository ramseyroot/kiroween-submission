import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { SEED_ALIASES, SEED_PRODUCTS } from "../seed-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { saveProduct } from "./products.save.strip.ts";
import { searchProducts } from "./products.search.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`products.search [db ${database}]: ${name}`, () => body(database));
}

const seeded = async (database: DatabaseKind) => {
  const env = await makeTestPorts({ database });
  for (const p of SEED_PRODUCTS) {
    const r = await runStrip(saveProduct, env.ports, p);
    if (!r.ok) throw new Error(`seed failed for ${p.regNo}`);
  }
  for (const a of SEED_ALIASES) {
    const r = await env.ports.database.write("aliases").create({ id: a.term, term: a.term, sameAs: a.sameAs });
    if (!r.ok) throw new Error(`alias failed for ${a.term}`);
  }
  return env;
};

type Env = Awaited<ReturnType<typeof seeded>>;
const search = (env: Env, input: { q: string; country?: string; category?: string }) => runStrip(searchProducts, env.ports, input);
const ids = (r: Awaited<ReturnType<typeof search>>): string[] => (r.ok ? r.value.results.map((x) => x.id) : []);

matrix("a spelling mistake still finds the product (paracetmol)", async (database) => {
  const env = await seeded(database);
  try {
    const ng = await search(env, { q: "paracetmol", country: "NG" });
    assert.equal(ng.ok, true);
    assert.deepEqual(ids(ng), ["ng-a41001"]);
    assert.equal(ng.ok && ng.value.results[0]?.matchedOn, "name");
    assert.deepEqual(ids(await search(env, { q: "paracetmol", country: "GH" })), ["gh-fdadr230101"]);
    for (const q of ["amoxicilin", "Amoxycillin", "metronidazol", "artemether lumefantrin"]) {
      assert.ok(ids(await search(env, { q, country: "NG" })).length >= 1, q);
    }
  } finally {
    env.cleanup();
  }
});

matrix("a common name finds the product through the alias list", async (database) => {
  const env = await seeded(database);
  try {
    const ng = await search(env, { q: "acetaminophen", country: "NG" });
    assert.equal(ng.ok, true);
    assert.deepEqual(ids(ng), ["ng-a41001"]);
    assert.equal(ng.ok && ng.value.results[0]?.matchedOn, "alias");
    assert.deepEqual(ids(await search(env, { q: "acetaminophen", country: "GH" })), ["gh-fdadr230101"]);
    assert.ok(ids(await search(env, { q: "tylenol", country: "NG" })).includes("ng-a41001"));
    assert.ok(ids(await search(env, { q: "albuterol", country: "NG" })).includes("ng-a41006"));
  } finally {
    env.cleanup();
  }
});

matrix("a brand name finds the product by its synonym", async (database) => {
  const env = await seeded(database);
  try {
    const r = await search(env, { q: "panadol", country: "GH" });
    assert.equal(r.ok && r.value.results[0]?.id, "gh-fdadr230101");
    assert.equal(r.ok && r.value.results[0]?.matchedOn, "synonym");
    assert.deepEqual(ids(await search(env, { q: "flagyl", country: "NG" })), ["ng-a41005"]);
    assert.deepEqual(ids(await search(env, { q: "flagyl", country: "GH" })), ["gh-fdadr230106"]);
  } finally {
    env.cleanup();
  }
});

matrix("a registration number comes first, in any form", async (database) => {
  const env = await seeded(database);
  try {
    for (const q of ["A4-1001", "a4 1001", "a41001"]) {
      const r = await search(env, { q, country: "NG" });
      assert.equal(r.ok && r.value.results[0]?.id, "ng-a41001", q);
      assert.equal(r.ok && r.value.results[0]?.score, 1000, q);
      assert.equal(r.ok && r.value.results[0]?.matchedOn, "regNo", q);
    }
    const gh = await search(env, { q: "fda/dr 23-0103", country: "GH" });
    assert.equal(gh.ok && gh.value.results[0]?.id, "gh-fdadr230103");
  } finally {
    env.cleanup();
  }
});

matrix("country and category filters narrow the results", async (database) => {
  const env = await seeded(database);
  try {
    const soapNg = await search(env, { q: "soap", country: "ng", category: "cosmetic" });
    assert.deepEqual(ids(soapNg), ["ng-033002"]);
    const soapGh = await search(env, { q: "soap", country: "GH", category: "cosmetic" });
    assert.deepEqual(ids(soapGh), ["gh-fdacp230302"]);
    const none = await search(env, { q: "soap", country: "NG", category: "food" });
    assert.deepEqual(ids(none), []);
    const exactOtherCountry = await search(env, { q: "A4-1001", country: "GH" });
    assert.equal(ids(exactOtherCountry).includes("ng-a41001"), false);
  } finally {
    env.cleanup();
  }
});

matrix("Nigeria and Ghana never mix: every result is from the country asked for", async (database) => {
  const env = await seeded(database);
  try {
    for (const country of ["NG", "GH"] as const) {
      for (const q of ["paracetamol", "tablets", "demo", "soap", "amoxicillin", "pa"]) {
        const r = await search(env, { q, country });
        assert.equal(r.ok, true, `${country} ${q}`);
        for (const hit of r.ok ? r.value.results : []) assert.equal(hit.country, country, `${country} ${q} ${hit.id}`);
      }
    }
  } finally {
    env.cleanup();
  }
});

matrix("a query under 3 letters matches by prefix only", async (database) => {
  const env = await seeded(database);
  try {
    const r = await search(env, { q: "pa", country: "NG" });
    assert.equal(r.ok, true);
    const found = r.ok ? r.value.results : [];
    assert.ok(found.length >= 2);
    for (const hit of found) {
      const text = `${hit.name} ${hit.synonym ?? ""} ${hit.ingredients ?? ""}`.toLowerCase();
      assert.ok(text.split(/[^a-z0-9]+/).some((w) => w.startsWith("pa")), hit.name);
    }
  } finally {
    env.cleanup();
  }
});

matrix("no match is an empty list, not an error", async (database) => {
  const env = await seeded(database);
  try {
    const r = await search(env, { q: "qqqqzzzz", country: "NG" });
    assert.deepEqual(r.ok && r.value, { results: [] });
  } finally {
    env.cleanup();
  }
});

matrix("bad input is a validation error", async (database) => {
  const env = await seeded(database);
  try {
    for (const input of [{ q: "", country: "NG" }, { q: "x".repeat(101), country: "NG" }, { q: "soap" }, { q: "soap", country: "KE" }, { q: "soap", country: "NG", category: "toys" }]) {
      const r = await search(env, input);
      assert.equal(!r.ok && r.error.kind, "validation", JSON.stringify(input).slice(0, 40));
    }
  } finally {
    env.cleanup();
  }
});

matrix("a product saved later is searchable at once, and a changed name drops the old one", async (database) => {
  const env = await seeded(database);
  try {
    assert.deepEqual(ids(await search(env, { q: "ciprofloxacin", country: "NG" })), []);
    const first = SEED_PRODUCTS[0];
    assert.ok(first);
    const saved = await runStrip(saveProduct, env.ports, { ...first, regNo: "A4-9999", name: "Ciprofloxacin Tablets", synonym: null, ingredients: "Ciprofloxacin" });
    assert.equal(saved.ok, true);
    assert.deepEqual(ids(await search(env, { q: "ciproflaxacin", country: "NG" })), ["ng-a49999"]);
    await runStrip(saveProduct, env.ports, { ...first, regNo: "A4-9999", name: "Zinc Tablets", synonym: null, ingredients: null });
    assert.deepEqual(ids(await search(env, { q: "ciprofloxacin", country: "NG" })), []);
  } finally {
    env.cleanup();
  }
});

test("products.search: memory and sqlite give the same answers (requirement 3.10)", async () => {
  const answers: string[] = [];
  for (const database of DATABASE_KINDS) {
    const env = await seeded(database);
    try {
      const out = [];
      for (const country of ["NG", "GH"]) {
        for (const q of ["paracetmol", "acetaminophen", "panadol", "a4 1001", "pa", "soap", "demo", "tablets", "qqqqzzzz"]) {
          out.push([country, q, await search(env, { q, country })]);
        }
      }
      answers.push(JSON.stringify(out));
    } finally {
      env.cleanup();
    }
  }
  assert.equal(answers.length, 2);
  assert.equal(answers[0], answers[1]);
});
