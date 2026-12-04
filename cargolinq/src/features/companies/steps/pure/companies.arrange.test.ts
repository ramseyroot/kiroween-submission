import assert from "node:assert/strict";
import { test } from "node:test";
import type { Company, LoadedList, Service, Vehicle } from "../../domain.ts";
import { makeTestPorts } from "../../testing.ts";
import { arrangeCompanies } from "./companies.arrange.ts";

const company = (id: string, name: string, status: Company["status"]): Company => ({
  id,
  name,
  status,
  phones: ["0244000001"],
  email: null,
  address: null,
  city: "Accra",
  region: "Greater Accra",
  accountId: status === "no_account" ? null : `acct-${id}`,
  sourceUrl: null,
  sourceName: null,
  fetchedAt: null,
  source: null,
});
const vehicle = (id: string, companyId: string, type: Vehicle["type"]): Vehicle => ({ id, companyId, type, capacityKg: 1000, volumeM3: null, refrigerated: false });
const service = (id: string, companyId: string, cargoTypes: Service["cargoTypes"]): Service => ({ id, companyId, cargoTypes, regions: ["Ashanti"], priceRule: "GHS 5 per km" });

const input = (over: Partial<LoadedList> = {}): LoadedList => ({
  companies: [
    company("c1", "Zeta Haulage", "verified"),
    company("c2", "alpha movers", "no_account"),
    company("c3", "Beta Freight", "verified"),
    company("c4", "Gone Ltd", "suspended"),
    company("c5", "Delta Pending", "pending"),
  ],
  vehicles: [vehicle("v1", "c1", "truck"), vehicle("v2", "c1", "van"), vehicle("v3", "c1", "truck"), vehicle("v9", "c2", "truck")],
  services: [service("s1", "c1", ["tyres", "food"]), service("s2", "c1", ["tyres"]), service("s9", "c2", ["drugs"])],
  cursor: null,
  limit: null,
  ...over,
});

const run = async (i: LoadedList) => {
  const { ports } = await makeTestPorts();
  return arrangeCompanies.execute(i, { stripId: "s", ports });
};

test("pure.companies.arrange: verified come first, each group by name ignoring case, and suspended are dropped", async () => {
  const r = await run(input());
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(r.value.items.map((c) => c.name), ["Beta Freight", "Zeta Haulage", "alpha movers", "Delta Pending"]);
    assert.equal(r.value.total, 4);
    assert.equal(r.value.nextCursor, null);
  }
});

test("pure.companies.arrange: each card has a tag, the union of cargo and vehicle types, and the details flag", async () => {
  const r = await run(input());
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const zeta = r.value.items.find((c) => c.id === "c1")!;
  assert.deepEqual(zeta, { id: "c1", name: "Zeta Haulage", city: "Accra", region: "Greater Accra", tag: "Verified", cargoTypes: ["tyres", "food"], vehicleTypes: ["truck", "van"], details: "known" });
  const beta = r.value.items.find((c) => c.id === "c3")!;
  assert.equal(beta.details, "unknown");
  assert.deepEqual(beta.cargoTypes, []);
  assert.equal(r.value.items.find((c) => c.id === "c5")!.tag, "Pending");
});

test("pure.companies.arrange: a company that is not on the platform is always details unknown, whatever is stored for it", async () => {
  const r = await run(input());
  assert.equal(r.ok, true);
  if (r.ok) {
    const alpha = r.value.items.find((c) => c.id === "c2")!;
    assert.equal(alpha.tag, "No account");
    assert.equal(alpha.details, "unknown");
    assert.deepEqual(alpha.cargoTypes, []);
    assert.deepEqual(alpha.vehicleTypes, []);
  }
});

test("pure.companies.arrange: pages are cut by the cursor, and the next cursor is the next start", async () => {
  const first = await run(input({ limit: 3 }));
  assert.equal(first.ok && first.value.items.length, 3);
  assert.equal(first.ok && first.value.nextCursor, "3");
  const second = await run(input({ limit: 3, cursor: "3" }));
  assert.equal(second.ok && second.value.items.length, 1);
  assert.equal(second.ok && second.value.nextCursor, null);
  assert.equal(second.ok && second.value.total, 4);
});

test("pure.companies.arrange: an empty directory is an empty page, and a cursor at the end is an empty page", async () => {
  const empty = await run(input({ companies: [], vehicles: [], services: [] }));
  assert.deepEqual(empty, { ok: true, value: { items: [], nextCursor: null, total: 0 } });
  const end = await run(input({ cursor: "4" }));
  assert.equal(end.ok && end.value.items.length, 0);
});

test("pure.companies.arrange: a bad cursor or page size is a validation error the user can see", async () => {
  for (const bad of [{ cursor: "abc" }, { cursor: "-1" }, { cursor: "1.5" }, { cursor: "99" }, { limit: 0 }, { limit: 51 }, { limit: 2.5 }]) {
    const r = await run(input(bad));
    assert.equal(r.ok, false, JSON.stringify(bad));
    if (!r.ok) {
      assert.equal(r.error.kind, "validation");
      assert.equal(r.error.audience, "user");
      assert.equal(r.error.userMessage, "That page link is not valid.");
    }
  }
});

test("pure.companies.arrange: the default page size is 20", async () => {
  const many = Array.from({ length: 25 }, (_, i) => company(`c${String(i).padStart(2, "0")}`, `Company ${String(i).padStart(2, "0")}`, "verified"));
  const r = await run(input({ companies: many, vehicles: [], services: [] }));
  assert.equal(r.ok && r.value.items.length, 20);
  assert.equal(r.ok && r.value.nextCursor, "20");
  assert.equal(r.ok && r.value.total, 25);
});
