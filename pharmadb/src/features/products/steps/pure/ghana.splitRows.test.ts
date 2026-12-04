import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { makeTestPorts } from "../../../../test-utils/ports.ts";
import { splitGhanaRows } from "./ghana.splitRows.ts";

const load = (name: string) => JSON.parse(readFileSync(new URL(`../../fixtures/ghana/${name}`, import.meta.url), "utf8")) as { data: Record<string, unknown>[] };
const real = load("fill-page-1.json").data[0]!;

async function split(rows: Record<string, unknown>[]) {
  const { ports } = await makeTestPorts();
  return splitGhanaRows.execute({ total: 12695, filtered: rows.length, rows }, { stripId: "t", ports });
}

const cases: { name: string; rows: Record<string, unknown>[]; check: (v: Awaited<ReturnType<typeof split>>) => void }[] = [
  {
    name: "a real row keeps its product fields under the register's names, with product_uuid as the id",
    rows: [real],
    check: (r) => {
      assert.equal(r.ok, true);
      if (!r.ok) return;
      const p = r.value.products[0]!;
      assert.equal(p.id, real.product_uuid);
      assert.equal(p.product_id, real.product_id);
      assert.equal(p.registration_number, real.registration_number);
      assert.equal(p.product_name, real.product_name);
      assert.equal(p.expiry_date, real.expiry_date);
      assert.equal(p.status, real.status);
      assert.equal(p.client_id, real.client_id);
      assert.equal(p.tls_verified, false);
      assert.equal(typeof p.hash, "string");
      assert.equal("id" in p && p.id === real.id, false, "the row id is the client's id and is not the product id");
      assert.equal(r.value.unknownFields.length, 0);
      assert.equal(r.value.idMismatch.length, 0);
    },
  },
  {
    name: "the client goes to its own record, keyed by client_id",
    rows: [real],
    check: (r) => {
      assert.equal(r.ok, true);
      if (!r.ok) return;
      const c = r.value.clients[0]!;
      assert.equal(c.id, String(real.client_id));
      assert.equal(c.client_name, real.client_name);
      assert.equal(c.client_ref_uuid, real.client_ref_uuid);
      assert.equal("client_id" in c, false);
    },
  },
  {
    name: "two products of one client make one client record",
    rows: [real, { ...real, product_uuid: "other-uuid", registration_number: "X-1" }],
    check: (r) => {
      assert.equal(r.ok && r.value.products.length, 2);
      assert.equal(r.ok && r.value.clients.length, 1);
    },
  },
  {
    name: "the hash changes when a product field changes, and not otherwise",
    rows: [real, real, { ...real, strength: "999 mg" }],
    check: (r) => {
      assert.equal(r.ok, true);
      if (!r.ok) return;
      const [a, b, c] = r.value.products;
      assert.equal(a!.hash, b!.hash);
      assert.notEqual(a!.hash, c!.hash);
    },
  },
  {
    name: "a field the register adds is named, and the known fields are still saved",
    rows: load("extra-field.json").data,
    check: (r) => {
      assert.equal(r.ok && r.value.unknownFields[0], "brand_new_field");
      assert.equal(r.ok && r.value.products.length, 1);
    },
  },
  {
    name: "a row with no product_uuid or no registration number is skipped and counted",
    rows: [real, { ...real, product_uuid: "" }, { ...real, product_uuid: "u2", registration_number: " " }, { ...real, product_uuid: null }],
    check: (r) => {
      assert.equal(r.ok && r.value.products.length, 1);
      assert.equal(r.ok && r.value.skipped, 3);
    },
  },
  {
    name: "a row whose id differs from client_id is named, and nothing is lost",
    rows: [{ ...real, id: 999999 }],
    check: (r) => {
      assert.equal(r.ok && r.value.idMismatch[0], real.product_uuid);
      assert.equal(r.ok && r.value.products.length, 1);
    },
  },
  {
    name: "a wrong date is kept as sent",
    rows: [{ ...real, expiry_date: "22027-10-01" }],
    check: (r) => assert.equal(r.ok && r.value.products[0]!.expiry_date, "22027-10-01"),
  },
  {
    name: "a number sent as text is stored as a number where the column is a number",
    rows: [{ ...real, client_id: "6661", dpt_id: "2" }],
    check: (r) => {
      assert.equal(r.ok && r.value.products[0]!.client_id, 6661);
      assert.equal(r.ok && r.value.products[0]!.dpt_id, 2);
    },
  },
  {
    name: "no rows is a normal empty answer",
    rows: [],
    check: (r) => assert.deepEqual(r.ok && [r.value.products.length, r.value.clients.length, r.value.skipped], [0, 0, 0]),
  },
];

for (const c of cases) test(`pure.ghana.splitRows: ${c.name}`, async () => c.check(await split(c.rows)));
