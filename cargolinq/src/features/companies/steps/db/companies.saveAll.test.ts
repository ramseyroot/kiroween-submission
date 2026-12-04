import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompany } from "../../domain.ts";
import type { CheckedSave } from "../../domain.ts";
import { addCompany, addService, addVehicle } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { saveCompanyAll } from "./companies.saveAll.ts";

const profile = (over: Partial<CheckedSave["profile"]> = {}): CheckedSave["profile"] => ({
  name: "Alpha Haulage",
  phones: ["0244000001", "0244000002"],
  email: "a@example.com",
  address: null,
  city: "Accra",
  region: "Greater Accra",
  vehicles: [{ type: "truck", capacityKg: 8000, volumeM3: null, refrigerated: true }],
  services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti", "Volta"], priceRule: "GHS 5 per km" }],
  ...over,
});

for (const database of DATABASE_KINDS) {
  test(`db.companies.saveAll (${database}): a first save creates a pending company with its vehicles and services`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveCompanyAll.execute({ accountId: "a1", profile: profile(), existing: null }, { stripId: "s", ports });
    assert.equal(r.ok && r.value.created, true, JSON.stringify(r));
    if (!r.ok) return;
    const stored = await ports.database.read("companies").get(r.value.companyId);
    assert.equal(stored.ok && stored.value !== null, true);
    if (!stored.ok || stored.value === null) return;
    const company = readCompany(stored.value);
    assert.equal(company.status, "pending");
    assert.equal(company.accountId, "a1");
    assert.deepEqual(company.phones, ["0244000001", "0244000002"]);
    const vehicles = await ports.database.read("vehicles").findBy("companyId", r.value.companyId);
    const services = await ports.database.read("services").findBy("companyId", r.value.companyId);
    assert.equal(vehicles.ok && vehicles.value.length, 1);
    assert.equal(services.ok && services.value[0]?.cargoTypes, ",tyres,food,");
  });

  test(`db.companies.saveAll (${database}): a later save replaces the vehicles and services and never changes the status`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha Haulage", accountId: "a1", status: "verified" });
    await addVehicle(ports, { id: "v1", companyId: "c1" });
    await addVehicle(ports, { id: "v2", companyId: "c1" });
    await addService(ports, { id: "s1", companyId: "c1" });
    const record = await ports.database.read("companies").get("c1");
    if (!record.ok || record.value === null) throw new Error("missing");
    const existing = readCompany(record.value);
    const r = await saveCompanyAll.execute({ accountId: "a1", profile: profile({ name: "Alpha Haulage Ltd", vehicles: [] }), existing }, { stripId: "s", ports });
    assert.equal(r.ok && r.value.created, false, JSON.stringify(r));
    assert.equal(r.ok && r.value.companyId, "c1");
    const after = await ports.database.read("companies").get("c1");
    assert.equal(after.ok && after.value?.name, "Alpha Haulage Ltd");
    assert.equal(after.ok && after.value?.status, "verified");
    const vehicles = await ports.database.read("vehicles").findBy("companyId", "c1");
    const services = await ports.database.read("services").findBy("companyId", "c1");
    assert.equal(vehicles.ok && vehicles.value.length, 0);
    assert.equal(services.ok && services.value.length, 1);
    assert.equal(services.ok && services.value[0]?.id === "s1", false);
  });

  test(`db.companies.saveAll (${database}): a name that is taken, ignoring case, is a conflict the user can fix, and nothing is written`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha Haulage", accountId: "a1" });
    const r = await saveCompanyAll.execute({ accountId: "a2", profile: profile({ name: "ALPHA haulage" }), existing: null }, { stripId: "s", ports });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, "conflict");
      assert.equal(r.error.audience, "user");
      assert.equal(r.error.userMessage, "A company with that name is already listed. Please choose another name.");
    }
    const vehicles = await ports.database.read("vehicles").list();
    const companies = await ports.database.read("companies").list();
    assert.equal(vehicles.ok && vehicles.value.items.length, 0);
    assert.equal(companies.ok && companies.value.items.length, 1);
  });

  test(`db.companies.saveAll (${database}): a company can save under its own current name`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha Haulage", accountId: "a1" });
    const record = await ports.database.read("companies").get("c1");
    if (!record.ok || record.value === null) throw new Error("missing");
    const r = await saveCompanyAll.execute({ accountId: "a1", profile: profile(), existing: readCompany(record.value) }, { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
  });
}
