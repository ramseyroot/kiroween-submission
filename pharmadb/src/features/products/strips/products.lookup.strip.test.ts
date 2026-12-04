import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { SEED_PRODUCTS } from "../seed-data.ts";
import { FOUND_MESSAGE, NOT_FOUND_MESSAGE } from "../domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { lookupProduct } from "./products.lookup.strip.ts";
import { saveProduct } from "./products.save.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`products.lookup [db ${database}]: ${name}`, () => body(database));
}

const seeded = async (database: DatabaseKind) => {
  const env = await makeTestPorts({ database });
  for (const p of SEED_PRODUCTS) {
    const r = await runStrip(saveProduct, env.ports, p);
    if (!r.ok) throw new Error(`seed failed for ${p.regNo}`);
  }
  return env;
};

matrix("finds a product, with its source details", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(lookupProduct, ports, { country: "NG", regNo: "A4-1001" });
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.value.result, "found");
    assert.equal(r.value.message, FOUND_MESSAGE);
    assert.equal(r.value.product?.name, "Paracetamol Tablets 500mg");
    assert.equal(r.value.product?.source, "nafdac");
    assert.equal(r.value.product?.sourceUrl, "https://greenbook.nafdac.gov.ng/");
    assert.equal(r.value.product?.tlsVerified, true);
    assert.equal(r.value.product?.fetchedAt, "2026-12-03T00:00:00.000Z");
  } finally {
    cleanup();
  }
});

matrix("case, dashes and spaces in the number do not matter", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    for (const regNo of ["a4-1001", "A4 1001", "a41001", " A4-1001 "]) {
      const r = await runStrip(lookupProduct, ports, { country: "ng", regNo });
      assert.equal(r.ok && r.value.result, "found", regNo);
    }
    const gh = await runStrip(lookupProduct, ports, { country: "GH", regNo: "fda/dr 23-0101" });
    assert.equal(gh.ok && gh.value.product?.tlsVerified, false);
  } finally {
    cleanup();
  }
});

matrix("a number we do not hold is a success with not_found and the fixed wording", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(lookupProduct, ports, { country: "NG", regNo: "ZZ-9999" });
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.deepEqual(r.value, { result: "not_found", message: NOT_FOUND_MESSAGE });
    assert.doesNotMatch(JSON.stringify(r.value), /\b(safe|fake)\b/i);
  } finally {
    cleanup();
  }
});

matrix("the same number in the other country is not found", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(lookupProduct, ports, { country: "GH", regNo: "A4-1001" });
    assert.equal(r.ok && r.value.result, "not_found");
  } finally {
    cleanup();
  }
});

matrix("an unknown country is a validation error", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(lookupProduct, ports, { country: "KE", regNo: "A4-1001" });
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.error.kind, "validation");
  } finally {
    cleanup();
  }
});
