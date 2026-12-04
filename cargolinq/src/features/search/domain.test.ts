import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_DAILY_CAP, CARGO_TYPES, FiltersSchema, MAX_TEXT, NO_FILTERS, REGIONS, VEHICLE_TYPES, collections } from "./domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "./testing.ts";

test("search/domain: the constants match the plan", () => {
  assert.deepEqual([...CARGO_TYPES], ["drugs", "food", "tyres", "general"]);
  assert.equal(REGIONS.length, 16);
  assert.equal(new Set(REGIONS).size, 16);
  assert.ok(VEHICLE_TYPES.length >= 4);
  assert.equal(AI_DAILY_CAP, 20);
  assert.equal(MAX_TEXT, 300);
});

test("search/domain: filters accept nulls and good values, and refuse the rest", () => {
  assert.equal(FiltersSchema.safeParse(NO_FILTERS).success, true);
  assert.equal(FiltersSchema.safeParse({ name: null, cargo: "tyres", vehicle: "truck", minKg: 5000, region: "Ashanti" }).success, true);
  const bad = [
    { ...NO_FILTERS, cargo: "guns" },
    { ...NO_FILTERS, vehicle: "boat" },
    { ...NO_FILTERS, region: "Atlantis" },
    { ...NO_FILTERS, minKg: 0 },
    { ...NO_FILTERS, minKg: -5 },
    { ...NO_FILTERS, minKg: 1.5 },
    { ...NO_FILTERS, minKg: 2_000_000 },
  ];
  for (const candidate of bad) assert.equal(FiltersSchema.safeParse(candidate).success, false, JSON.stringify(candidate));
});

for (const database of DATABASE_KINDS) {
  test(`search/domain (${database}): the searches collection migrates and stores a row with no typed text`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    assert.equal(collections.length, 1);
    const created = await ports.database.write("searches").create({ id: "s1", accountId: "a1", kind: "ai", filters: "{}", inputTokens: 10, outputTokens: 5 });
    assert.equal(created.ok, true, JSON.stringify(created));
    const found = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(found.ok && found.value.length, 1);
    assert.deepEqual(Object.keys(collections[0]!.fields).sort(), ["accountId", "filters", "inputTokens", "kind", "outputTokens"]);
  });
}
