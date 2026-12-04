import assert from "node:assert/strict";
import { test } from "node:test";
import { makeTestPorts } from "../../testing.ts";
import { parseSearchFilters } from "./search.parseFilters.ts";

type Query = { accountId: string | null; name: string | null; cargo: string | null; vehicle: string | null; minKg: string | null; region: string | null; cursor: string | null; limit: number | null };
const base: Query = { accountId: null, name: null, cargo: null, vehicle: null, minKg: null, region: null, cursor: null, limit: null };
const run = async (over: Partial<Query>) => {
  const { ports } = await makeTestPorts();
  return parseSearchFilters.execute({ ...base, ...over }, { stripId: "s", ports });
};

test("pure.search.parseFilters: empty values mean any, and the account and paging are passed on", async () => {
  const r = await run({ accountId: "a1", cargo: "", vehicle: "  ", cursor: "", limit: 5 });
  assert.deepEqual(r, { ok: true, value: { accountId: "a1", filters: { name: null, cargo: null, vehicle: null, minKg: null, region: null }, cursor: null, limit: 5 } });
});

test("pure.search.parseFilters: good values are read, trimmed and turned into numbers", async () => {
  const r = await run({ cargo: " tyres ", vehicle: "truck", minKg: " 5000 ", region: "Ashanti", cursor: "20" });
  assert.deepEqual(r.ok && r.value.filters, { name: null, cargo: "tyres", vehicle: "truck", minKg: 5000, region: "Ashanti" });
  assert.equal(r.ok && r.value.cursor, "20");
});

const bad: Array<[string, Partial<Query>, string]> = [
  ["an unknown cargo type", { cargo: "weapons" }, "Please check the cargo type filter."],
  ["an unknown vehicle", { vehicle: "boat" }, "Please check the vehicle filter."],
  ["an unknown region", { region: "Atlantis" }, "Please check the region filter."],
  ["text for a capacity", { minKg: "lots" }, "Please check the capacity filter."],
  ["a zero capacity", { minKg: "0" }, "Please check the capacity filter."],
  ["a negative capacity", { minKg: "-5" }, "Please check the capacity filter."],
  ["a fractional capacity", { minKg: "1.5" }, "Please check the capacity filter."],
  ["a capacity above one million", { minKg: "1000001" }, "Please check the capacity filter."],
  ["a value in the wrong letter case", { cargo: "Tyres" }, "Please check the cargo type filter."],
];
for (const [label, over, message] of bad) {
  test(`pure.search.parseFilters: ${label} is a validation error that names the filter`, async () => {
    const r = await run(over);
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, "validation");
      assert.equal(r.error.audience, "user");
      assert.equal(r.error.userMessage, message);
    }
  });
}

test("pure.search.parseFilters: the error never repeats what was typed", async () => {
  const r = await run({ cargo: "secret-value-123" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(JSON.stringify(r.error).includes("secret-value-123"), false);
});

test("pure.search.parseFilters: a blank name means any, and a name is trimmed", async () => {
  const blank = await run({ name: "   " });
  assert.equal(blank.ok && blank.value.filters.name, null);
  const named = await run({ name: "  Tyre   Movers " });
  assert.equal(named.ok && named.value.filters.name, "Tyre   Movers");
});

test("pure.search.parseFilters: 100 characters of name pass and 101 are refused without repeating the text", async () => {
  const ok = await run({ name: "a".repeat(100) });
  assert.equal(ok.ok, true);
  const typed = "b".repeat(101);
  const r = await run({ name: typed });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.error.kind, "validation");
    assert.equal(r.error.userMessage, "Please check the company name filter.");
    assert.equal(JSON.stringify(r.error).includes(typed), false);
  }
});
