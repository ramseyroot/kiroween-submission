import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { SEED_PRODUCTS } from "../seed-data.ts";
import { trigramsOf } from "../domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { saveProduct } from "./products.save.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`products.save [db ${database}]: ${name}`, () => body(database));
}

const first = SEED_PRODUCTS[0];
if (!first) throw new Error("demo data is empty");

matrix("stores the product with its ids, search text and pieces", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(saveProduct, ports, first);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.value.id, "ng-a41001");
    assert.equal("tokens" in r.value, false);
    const stored = await ports.database.read("products").get("ng-a41001");
    assert.equal(stored.ok && stored.value?.regKey, "a41001");
    assert.equal(stored.ok && stored.value?.searchText, "paracetamol tablets 500mg parastat paracetamol demo pharma nigeria ltd");
    assert.equal(stored.ok && stored.value?.tlsVerified, true);
    const pieces = await ports.database.read("product_tokens").findBy("productId", "ng-a41001");
    assert.equal(pieces.ok && pieces.value.length, trigramsOf("paracetamol tablets 500mg parastat paracetamol demo pharma nigeria ltd").length);
  } finally {
    cleanup();
  }
});

matrix("saving the same number twice updates it and never adds a second record", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const a = await runStrip(saveProduct, ports, first);
    const b = await runStrip(saveProduct, ports, { ...first, regNo: "a4 1001", name: "Paracetamol Syrup", status: "withdrawn" });
    assert.equal(a.ok && b.ok, true);
    const all = await ports.database.read("products").findBy("country", "NG");
    assert.equal(all.ok && all.value.length, 1);
    assert.equal(all.ok && all.value[0]?.name, "Paracetamol Syrup");
    assert.equal(all.ok && all.value[0]?.status, "withdrawn");
  } finally {
    cleanup();
  }
});

matrix("a changed name replaces the old pieces", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await runStrip(saveProduct, ports, first);
    await runStrip(saveProduct, ports, { ...first, name: "Zinc Tablets", synonym: null, ingredients: "Zinc", applicant: null });
    const pieces = await ports.database.read("product_tokens").findBy("productId", "ng-a41001");
    assert.equal(pieces.ok, true);
    if (!pieces.ok) return;
    const tokens = pieces.value.map((r) => r.token).sort();
    assert.deepEqual(tokens, trigramsOf("zinc tablets zinc"));
  } finally {
    cleanup();
  }
});

matrix("the same country and number on the other country is a different product", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await runStrip(saveProduct, ports, first);
    const gh = await runStrip(saveProduct, ports, { ...first, country: "GH" });
    assert.equal(gh.ok && gh.value.id, "gh-a41001");
  } finally {
    cleanup();
  }
});

matrix("a missing source link is a validation error and nothing is stored", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const { sourceUrl: _omit, ...rest } = first;
    const r = await runStrip(saveProduct, ports, rest as unknown as typeof first);
    assert.equal(r.ok, false);
    if (r.ok) return;
    assert.equal(r.error.kind, "validation");
    const stored = await ports.database.read("products").findBy("country", "NG");
    assert.equal(stored.ok && stored.value.length, 0);
  } finally {
    cleanup();
  }
});

matrix("a number with no letters or digits is a validation error", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(saveProduct, ports, { ...first, regNo: " -/ " });
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.error.kind, "validation");
  } finally {
    cleanup();
  }
});

matrix("all 30 demo products save", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    for (const p of SEED_PRODUCTS) {
      const r = await runStrip(saveProduct, ports, p);
      assert.equal(r.ok, true, `${p.country} ${p.regNo}`);
    }
    const ng = await ports.database.read("products").findBy("country", "NG");
    const gh = await ports.database.read("products").findBy("country", "GH");
    assert.equal(ng.ok && ng.value.length, 15);
    assert.equal(gh.ok && gh.value.length, 15);
  } finally {
    cleanup();
  }
});
