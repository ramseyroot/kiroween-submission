import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_FILTERS } from "./domain.ts";
import type { Directory, Filters } from "./domain.ts";
import { findCompanies } from "./match.ts";

const directory: Directory = {
  companies: [
    { id: "c1", name: "Tyre Movers", status: "verified", city: "Kumasi", region: "Ashanti" },
    { id: "c2", name: "Medi Route", status: "verified", city: "Accra", region: "Greater Accra" },
    { id: "c3", name: "Green Pending", status: "pending", city: "Ho", region: "Volta" },
    { id: "c4", name: "alpha Carriers", status: "no_account", city: "Cape Coast", region: "Central" },
    { id: "c5", name: "Gone Ltd", status: "suspended", city: "Accra", region: "Greater Accra" },
  ],
  vehicles: [
    { companyId: "c1", type: "truck", capacityKg: 12000 },
    { companyId: "c1", type: "trailer", capacityKg: 28000 },
    { companyId: "c2", type: "van", capacityKg: 1200 },
    { companyId: "c3", type: "pickup", capacityKg: 900 },
    { companyId: "c5", type: "truck", capacityKg: 9000 },
  ],
  services: [
    { companyId: "c1", cargoTypes: ["tyres", "general"], regions: ["Ashanti", "Bono"] },
    { companyId: "c2", cargoTypes: ["drugs"], regions: ["Greater Accra", "Central"] },
    { companyId: "c3", cargoTypes: ["food"], regions: ["Volta"] },
    { companyId: "c5", cargoTypes: ["tyres"], regions: ["Greater Accra"] },
  ],
};

const names = (filters: Partial<Filters>, cursor: string | null = null, limit: number | null = null): string[] => {
  const r = findCompanies(directory, { ...NO_FILTERS, ...filters }, cursor, limit);
  if (!("page" in r)) throw new Error(`problem: ${r.problem}`);
  return r.page.items.map((c) => c.name);
};

test("search/match: no filters list everything except suspended, verified first, then by name ignoring case", () => {
  assert.deepEqual(names({}), ["Medi Route", "Tyre Movers", "alpha Carriers", "Green Pending"]);
});

test("search/match: a company that is not on the platform matches every filter, tagged details unknown", () => {
  assert.deepEqual(names({ cargo: "tyres" }), ["Tyre Movers", "alpha Carriers"]);
  const r = findCompanies(directory, { ...NO_FILTERS, vehicle: "motorbike", minKg: 50000 }, null, null);
  assert.equal("page" in r && r.page.items.length, 1);
  if ("page" in r) {
    assert.equal(r.page.items[0]!.name, "alpha Carriers");
    assert.equal(r.page.items[0]!.details, "unknown");
    assert.equal(r.page.items[0]!.tag, "No account");
  }
});

test("search/match: cargo, vehicle and region match exactly", () => {
  assert.deepEqual(names({ cargo: "drugs" }), ["Medi Route", "alpha Carriers"]);
  assert.deepEqual(names({ vehicle: "van" }), ["Medi Route", "alpha Carriers"]);
  assert.deepEqual(names({ region: "Volta" }), ["alpha Carriers", "Green Pending"]);
  assert.deepEqual(names({ region: "Central" }), ["Medi Route", "alpha Carriers"]);
});

test("search/match: the capacity is a minimum, taken from one vehicle", () => {
  assert.deepEqual(names({ minKg: 10000 }), ["Tyre Movers", "alpha Carriers"]);
  assert.deepEqual(names({ minKg: 1000 }), ["Medi Route", "Tyre Movers", "alpha Carriers"]);
  assert.deepEqual(names({ vehicle: "trailer", minKg: 20000 }), ["Tyre Movers", "alpha Carriers"]);
  assert.deepEqual(names({ vehicle: "truck", minKg: 20000 }), ["alpha Carriers"]);
});

test("search/match: cargo and region must both fit in the same service", () => {
  assert.deepEqual(names({ cargo: "tyres", region: "Ashanti" }), ["Tyre Movers", "alpha Carriers"]);
  assert.deepEqual(names({ cargo: "drugs", region: "Ashanti" }), ["alpha Carriers"]);
});

test("search/match: a suspended company never shows, even when it fits", () => {
  assert.equal(names({ cargo: "tyres", vehicle: "truck" }).includes("Gone Ltd"), false);
});

test("search/match: cards carry a tag, the cargo and vehicle types, and the details flag", () => {
  const r = findCompanies(directory, NO_FILTERS, null, null);
  assert.equal("page" in r, true);
  if (!("page" in r)) return;
  const tyre = r.page.items.find((c) => c.id === "c1")!;
  assert.deepEqual(tyre, { id: "c1", name: "Tyre Movers", city: "Kumasi", region: "Ashanti", tag: "Verified", cargoTypes: ["tyres", "general"], vehicleTypes: ["truck", "trailer"], details: "known" });
  assert.equal(r.page.items.find((c) => c.id === "c3")!.tag, "Pending");
  assert.equal(r.page.total, 4);
});

test("search/match: pages are cut by the cursor, and a bad cursor or size is a problem", () => {
  assert.deepEqual(names({}, null, 3), ["Medi Route", "Tyre Movers", "alpha Carriers"]);
  const first = findCompanies(directory, NO_FILTERS, null, 3);
  assert.equal("page" in first && first.page.nextCursor, "3");
  assert.deepEqual(names({}, "3", 3), ["Green Pending"]);
  assert.deepEqual(findCompanies(directory, NO_FILTERS, "abc", null), { problem: "cursor" });
  assert.deepEqual(findCompanies(directory, NO_FILTERS, "99", null), { problem: "cursor" });
  assert.deepEqual(findCompanies(directory, NO_FILTERS, null, 0), { problem: "size" });
  assert.deepEqual(findCompanies(directory, NO_FILTERS, null, 51), { problem: "size" });
  assert.deepEqual(findCompanies(directory, NO_FILTERS, null, 2.5), { problem: "size" });
});

test("search/match: nothing fits gives an empty page, not a problem", () => {
  const r = findCompanies({ companies: [{ id: "c1", name: "A", status: "verified", city: "X", region: "Ashanti" }], vehicles: [], services: [] }, { ...NO_FILTERS, cargo: "food" }, null, null);
  assert.deepEqual(r, { page: { items: [], nextCursor: null, total: 0 } });
});

test("search/match: the name filter finds part of a name, ignoring letter case", () => {
  assert.deepEqual(names({ name: "tyre" }), ["Tyre Movers"]);
  assert.deepEqual(names({ name: "MOVERS" }), ["Tyre Movers"]);
  assert.deepEqual(names({ name: "nothing like it" }), []);
});

test("search/match: a company that is not on the platform is matched by its name, not by every name", () => {
  assert.deepEqual(names({ name: "alpha" }), ["alpha Carriers"]);
  assert.deepEqual(names({ name: "medi" }), ["Medi Route"]);
});

test("search/match: the name combines with the other filters, and a suspended company stays hidden", () => {
  assert.deepEqual(names({ name: "e", cargo: "tyres" }), ["Tyre Movers", "alpha Carriers"]);
  assert.deepEqual(names({ name: "movers", cargo: "drugs" }), []);
  assert.deepEqual(names({ name: "gone" }), []);
});
