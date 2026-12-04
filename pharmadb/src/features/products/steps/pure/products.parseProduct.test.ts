import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED_PRODUCTS } from "../../seed-data.ts";
import { makeTestPorts } from "../../testing.ts";
import { parseProduct } from "./products.parseProduct.ts";

const first = SEED_PRODUCTS[0];
if (!first) throw new Error("demo data is empty");

const run = async (input: unknown) => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    return await parseProduct.execute(input as typeof first, { stripId: "s", ports });
  } finally {
    cleanup();
  }
};

test("pure.products.parseProduct: sets id, reg key, search text and pieces", async () => {
  const r = await run(first);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.id, "ng-a41001");
  assert.equal(r.value.regKey, "a41001");
  assert.match(r.value.searchText, /^paracetamol tablets 500mg parastat/);
  assert.ok(r.value.tokens.includes("par"));
  assert.equal(r.value.hash.length, 64);
});

test("pure.products.parseProduct: the hash ignores fetchedAt and raw, and changes with a register field", async () => {
  const a = await run(first);
  const b = await run({ ...first, fetchedAt: "2027-01-01T00:00:00.000Z", raw: "{}" });
  const c = await run({ ...first, status: "expired" });
  assert.equal(a.ok && b.ok && c.ok, true);
  if (!a.ok || !b.ok || !c.ok) return;
  assert.equal(a.value.hash, b.value.hash);
  assert.notEqual(a.value.hash, c.value.hash);
});

test("pure.products.parseProduct: empty text becomes null", async () => {
  const r = await run({ ...first, synonym: "  ", ingredients: undefined });
  assert.equal(r.ok && r.value.synonym, null);
  assert.equal(r.ok && r.value.ingredients, null);
});

test("pure.products.parseProduct: errors", async () => {
  const cases: [string, unknown][] = [
    ["no source", { ...first, source: undefined }],
    ["no source link", { ...first, sourceUrl: "" }],
    ["no fetch time", { ...first, fetchedAt: undefined }],
    ["bad country", { ...first, country: "US" }],
    ["number with no letters or digits", { ...first, regNo: "-- /" }],
  ];
  for (const [label, input] of cases) {
    const r = await run(input);
    assert.equal(r.ok, false, label);
    assert.equal(!r.ok && r.error.kind, "validation", label);
  }
});
