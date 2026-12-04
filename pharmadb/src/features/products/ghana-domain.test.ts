import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  categoryOfGhana,
  GHANA_CLIENT_FIELDS,
  GHANA_CLIENTS,
  GHANA_PRODUCT_FIELDS,
  GHANA_PRODUCTS,
  GHANA_SKIPPED,
  realDate,
  statusOfGhana,
} from "./ghana-domain.ts";

const page = JSON.parse(readFileSync(new URL("./fixtures/ghana/fill-page-1.json", import.meta.url), "utf8")) as {
  recordsTotal: number;
  data: Record<string, unknown>[];
};

test("every field of a recorded row is known: product, client or skipped", () => {
  const known = new Set<string>([...GHANA_PRODUCT_FIELDS, ...GHANA_CLIENT_FIELDS, ...GHANA_SKIPPED]);
  for (const row of page.data) for (const key of Object.keys(row)) assert.ok(known.has(key), `unknown field ${key}`);
});

test("every stored field is a field of the recorded rows, and has a column", () => {
  const keys = new Set(Object.keys(page.data[0]!));
  for (const f of [...GHANA_PRODUCT_FIELDS, ...GHANA_CLIENT_FIELDS]) assert.ok(keys.has(f), `${f} is not in the row`);
  const productColumns = new Set(Object.keys(GHANA_PRODUCTS.fields));
  for (const f of GHANA_PRODUCT_FIELDS) if (f !== "product_uuid") assert.ok(productColumns.has(f), `ghana_products lacks ${f}`);
  const clientColumns = new Set(Object.keys(GHANA_CLIENTS.fields));
  for (const f of GHANA_CLIENT_FIELDS) if (f !== "client_id") assert.ok(clientColumns.has(f), `ghana_clients lacks ${f}`);
});

test("the row id is the client id in the recorded rows", () => {
  for (const row of page.data) assert.equal(row.id, row.client_id);
});

test("status: Valid and months to expiry are active", () => {
  const table: [string | null, string][] = [
    ["Valid", "active"],
    ["3 months to expiry", "active"],
    ["1 month to expiry", "active"],
    ["Expired", "expired"],
    ["Withdrawn", "withdrawn"],
    ["Suspended", "withdrawn"],
    ["Pending", "unknown"],
    [null, "unknown"],
  ];
  for (const [text, want] of table) assert.equal(statusOfGhana(text), want, String(text));
});

test("category maps the register's words", () => {
  const table: [string | null, string][] = [["Drug", "drug"], ["DRUGS", "drug"], ["Food", "food"], ["FOOD", "food"], ["Cosmetics", "cosmetic"], ["Medical Devices", "device"], [null, "other"]];
  for (const [text, want] of table) assert.equal(categoryOfGhana(text), want, String(text));
});

test("realDate keeps real dates and rejects 22027-10-01", () => {
  assert.equal(realDate("2027-11-01"), "2027-11-01");
  assert.equal(realDate("2027-11-01T10:00:00Z"), "2027-11-01");
  assert.equal(realDate("22027-10-01"), null);
  assert.equal(realDate("2027-02-31"), null);
  assert.equal(realDate(null), null);
});
