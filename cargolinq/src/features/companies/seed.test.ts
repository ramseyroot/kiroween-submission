import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompany, readService, readVehicle, CARGO_TYPES } from "./domain.ts";
import { seedCompanies } from "./seed.ts";
import { DATABASE_KINDS, makeSeededTestPorts, makeTestPorts } from "./testing.ts";

async function everything(ports: Awaited<ReturnType<typeof makeTestPorts>>["ports"]) {
  const companies = await ports.database.read("companies").list({ limit: 200 });
  const vehicles = await ports.database.read("vehicles").list({ limit: 200 });
  const services = await ports.database.read("services").list({ limit: 200 });
  if (!companies.ok || !vehicles.ok || !services.ok) throw new Error("read failed");
  return {
    companies: companies.value.items.map(readCompany),
    vehicles: vehicles.value.items.map(readVehicle),
    services: services.value.items.map(readService),
    raw: companies.value.items,
  };
}

for (const database of DATABASE_KINDS) {
  test(`companies/seed (${database}): adds 12 companies, 8 verified and 4 not on the platform, all marked seed`, async (t) => {
    const { ports, cleanup } = await makeSeededTestPorts({ database });
    t.after(cleanup);
    const data = await everything(ports);
    assert.equal(data.companies.length, 12);
    assert.equal(data.companies.filter((c) => c.status === "verified").length, 8);
    assert.equal(data.companies.filter((c) => c.status === "no_account").length, 4);
    assert.equal(data.companies.every((c) => c.source === "seed"), true);
  });

  test(`companies/seed (${database}): running it twice adds nothing`, async (t) => {
    const { ports, cleanup } = await makeSeededTestPorts({ database });
    t.after(cleanup);
    const before = await everything(ports);
    const again = await seedCompanies(ports);
    assert.equal(again.ok, true);
    const after = await everything(ports);
    assert.equal(after.companies.length, before.companies.length);
    assert.equal(after.vehicles.length, before.vehicles.length);
    assert.equal(after.services.length, before.services.length);
  });

  test(`companies/seed (${database}): it covers every cargo type, at least five regions and at least three vehicle types`, async (t) => {
    const { ports, cleanup } = await makeSeededTestPorts({ database });
    t.after(cleanup);
    const data = await everything(ports);
    const cargo = new Set(data.services.flatMap((s) => s.cargoTypes));
    for (const type of CARGO_TYPES) assert.equal(cargo.has(type), true, type);
    assert.ok(new Set(data.companies.map((c) => c.region)).size >= 5);
    assert.ok(new Set(data.vehicles.map((v) => v.type)).size >= 3);
  });

  test(`companies/seed (${database}): a verified company has an account, a vehicle and a service, and a no-account one has a source and nothing else`, async (t) => {
    const { ports, cleanup } = await makeSeededTestPorts({ database });
    t.after(cleanup);
    const data = await everything(ports);
    for (const c of data.companies) {
      const vehicles = data.vehicles.filter((v) => v.companyId === c.id);
      const services = data.services.filter((s) => s.companyId === c.id);
      if (c.status === "verified") {
        assert.notEqual(c.accountId, null, c.name);
        assert.ok(vehicles.length >= 1 && services.length >= 1, c.name);
        assert.ok(services.every((s) => s.cargoTypes.length >= 1 && s.regions.length >= 1 && s.priceRule.length <= 300), c.name);
      } else {
        assert.equal(c.accountId, null, c.name);
        assert.ok(c.sourceUrl?.startsWith("https://") && c.sourceName && c.fetchedAt, c.name);
        assert.equal(vehicles.length + services.length, 0, c.name);
      }
    }
  });

  test(`companies/seed (${database}): it never runs in prod`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database, env: "prod" });
    t.after(cleanup);
    const r = await seedCompanies(ports);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error.kind, "forbidden");
    const data = await everything(ports);
    assert.equal(data.companies.length, 0);
  });
}
