import assert from "node:assert/strict";
import { test } from "node:test";
import type { DbRecord } from "../../ports/database.ts";
import { CARGO_TYPES, ProfileInputSchema, REGIONS, VEHICLE_TYPES, collections, packList, readCompany, readList, readService, readVehicle } from "./domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "./testing.ts";

const base = { id: "c1", createdAt: "2026-12-04T00:00:00.000Z", updatedAt: "2026-12-04T00:00:00.000Z" };

test("companies/domain: the constants match the plan", () => {
  assert.deepEqual([...CARGO_TYPES], ["drugs", "food", "tyres", "general"]);
  assert.equal(REGIONS.length, 16);
  assert.equal(new Set(REGIONS).size, 16);
  assert.ok(VEHICLE_TYPES.length >= 4);
});

test("companies/domain: a list packs into one text and reads back, and an empty text is an empty list", () => {
  assert.equal(packList(["tyres", "food"]), ",tyres,food,");
  assert.deepEqual(readList(",tyres,food,"), ["tyres", "food"]);
  assert.deepEqual(readList(packList([])), []);
  assert.deepEqual(readList(""), []);
});

test("companies/domain: a stored company reads back with its lists and nulls", () => {
  const record = { ...base, name: "Kumasi Haulage", nameKey: "kumasi haulage", status: "verified", phones: ",0244000001,0244000002,", city: "Kumasi", region: "Ashanti", accountId: "a1", email: null } as DbRecord;
  const company = readCompany(record);
  assert.deepEqual(company.phones, ["0244000001", "0244000002"]);
  assert.equal(company.email, null);
  assert.equal(company.sourceUrl, null);
  assert.equal(company.accountId, "a1");
});

test("companies/domain: a stored company with an unknown status does not read", () => {
  const record = { ...base, name: "X", status: "banned", phones: ",1,", city: "A", region: "Ashanti" } as DbRecord;
  assert.throws(() => readCompany(record));
});

test("companies/domain: a stored vehicle and service read back", () => {
  const vehicle = readVehicle({ ...base, id: "v1", companyId: "c1", type: "truck", capacityKg: 8000, refrigerated: true } as DbRecord);
  assert.deepEqual(vehicle, { id: "v1", companyId: "c1", type: "truck", capacityKg: 8000, volumeM3: null, refrigerated: true });
  const service = readService({ ...base, id: "s1", companyId: "c1", cargoTypes: ",tyres,food,", regions: ",Ashanti,", priceRule: "GHS 5 per km" } as DbRecord);
  assert.deepEqual(service.cargoTypes, ["tyres", "food"]);
  assert.deepEqual(service.regions, ["Ashanti"]);
});

const profile = {
  name: "Kumasi Haulage",
  phones: ["0244000001"],
  email: null,
  address: null,
  city: "Kumasi",
  region: "Ashanti",
  vehicles: [{ type: "truck", capacityKg: 8000, volumeM3: null, refrigerated: false }],
  services: [{ cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }],
};

test("companies/domain: a good profile passes, and it has no status field to set", () => {
  const parsed = ProfileInputSchema.safeParse({ ...profile, status: "verified" });
  assert.equal(parsed.success, true);
  assert.equal(parsed.success && "status" in parsed.data, false);
});

test("companies/domain: a bad profile is refused", () => {
  const bad = [
    { ...profile, name: "" },
    { ...profile, region: "Atlantis" },
    { ...profile, phones: [] },
    { ...profile, vehicles: [{ type: "truck", capacityKg: 0, volumeM3: null, refrigerated: false }] },
    { ...profile, services: [{ cargoTypes: [], regions: ["Ashanti"], priceRule: "" }] },
    { ...profile, services: [{ cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "x".repeat(301) }] },
  ];
  for (const candidate of bad) assert.equal(ProfileInputSchema.safeParse(candidate).success, false);
});

for (const database of DATABASE_KINDS) {
  test(`companies/domain (${database}): the three collections migrate and a company and its parts store`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    assert.equal(collections.length, 3);
    const c = await ports.database.write("companies").create({ id: "c1", name: "A", nameKey: "A", status: "verified", phones: ",1,", city: "Accra", region: "Greater Accra" });
    assert.equal(c.ok, true, JSON.stringify(c));
    const dup = await ports.database.write("companies").create({ id: "c2", name: "a", nameKey: "a", status: "verified", phones: ",1,", city: "Accra", region: "Greater Accra" });
    assert.equal(dup.ok === false && dup.error.kind, "conflict");
    const v = await ports.database.write("vehicles").create({ id: "v1", companyId: "c1", type: "van", capacityKg: 1000, refrigerated: false });
    assert.equal(v.ok, true);
    const found = await ports.database.read("vehicles").findBy("companyId", "c1");
    assert.equal(found.ok && found.value.length, 1);
  });
}
