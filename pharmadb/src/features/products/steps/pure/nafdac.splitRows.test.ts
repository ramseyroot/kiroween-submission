import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { makeTestPorts } from "../../../../test-utils/ports.ts";
import { splitGreenbookRows } from "./nafdac.splitRows.ts";

const lookup = JSON.parse(readFileSync(new URL("../../fixtures/greenbook/lookup-A6-0457.json", import.meta.url), "utf8")) as { data: Record<string, unknown>[] };
const real = lookup.data[0]!;

async function split(rows: Record<string, unknown>[]) {
  const { ports } = await makeTestPorts();
  return splitGreenbookRows.execute({ total: rows.length, rows }, { stripId: "t", ports });
}

const cases: { name: string; rows: Record<string, unknown>[]; check: (v: Awaited<ReturnType<typeof split>>) => void }[] = [
  {
    name: "a real row keeps every field, NAFDAC as nafdac, and the id padded",
    rows: [real],
    check: (r) => {
      assert.equal(r.ok, true);
      if (!r.ok) return;
      const p = r.value.products[0]!;
      assert.equal(p.id, String(real.product_id).padStart(8, "0"));
      assert.equal(p.product_id, real.product_id);
      assert.equal(p.nafdac, real.NAFDAC);
      assert.equal(p.expiry_date, real.expiry_date);
      assert.equal(p.status, real.status);
      assert.equal(p.form_id, String(real.form_id));
      assert.equal(typeof p.hash, "string");
      assert.equal(r.value.unknownFields.length, 0);
    },
  },
  {
    name: "linked objects go to their own tables, once each",
    rows: [real, { ...real, product_id: Number(real.product_id) + 1 }],
    check: (r) => {
      assert.equal(r.ok && r.value.products.length, 2);
      assert.equal(r.ok && r.value.applicants.length, 1);
      assert.equal(r.ok && r.value.applicants[0]?.name, (real.applicant as { name: string }).name);
    },
  },
  {
    name: "an unknown top-level field and an unknown linked field are named",
    rows: [{ ...real, shelf_life: "2y", form: { ...(real.form as object), colour: "red" } }],
    check: (r) => assert.deepEqual(r.ok && r.value.unknownFields, ["form.colour", "shelf_life"]),
  },
  {
    name: "a row with no number or no product id is skipped and counted",
    rows: [{ ...real, NAFDAC: "" }, { ...real, product_id: null }],
    check: (r) => {
      assert.equal(r.ok && r.value.products.length, 0);
      assert.equal(r.ok && r.value.skipped, 2);
    },
  },
  {
    name: "the joined copies and the row number are not stored and not reported",
    rows: [{ ...real, DT_RowIndex: 3, applicant_name: "x" }],
    check: (r) => {
      assert.deepEqual(r.ok && r.value.unknownFields, []);
      assert.equal(r.ok && "applicant_name" in r.value.products[0]!, false);
    },
  },
  {
    name: "a changed field changes the hash",
    rows: [real, { ...real, product_id: real.product_id, status: "Ongoing Renewal" }],
    check: (r) => assert.notEqual(r.ok && r.value.products[0]?.hash, r.ok && r.value.products[1]?.hash),
  },
];

for (const c of cases) test(`pure.nafdac.splitRows: ${c.name}`, async () => c.check(await split(c.rows)));
