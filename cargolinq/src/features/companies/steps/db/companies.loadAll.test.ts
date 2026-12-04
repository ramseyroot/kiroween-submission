import assert from "node:assert/strict";
import { test } from "node:test";
import { addCompany, addService, addVehicle } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { loadAllCompanies } from "./companies.loadAll.ts";

for (const database of DATABASE_KINDS) {
  test(`db.companies.loadAll (${database}): reads all three collections and passes the request on`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await addCompany(ports, { id: "c2", name: "Beta", status: "no_account", accountId: null });
    await addVehicle(ports, { id: "v1", companyId: "c1" });
    await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["tyres"] });
    const r = await loadAllCompanies.execute({ cursor: "20", limit: 5 }, { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.deepEqual(r.value.companies.map((c) => c.id), ["c1", "c2"]);
      assert.equal(r.value.companies[1]!.status, "no_account");
      assert.equal(r.value.companies[1]!.sourceName, "Example directory");
      assert.deepEqual(r.value.vehicles.map((v) => v.id), ["v1"]);
      assert.deepEqual(r.value.services[0]!.cargoTypes, ["tyres"]);
      assert.equal(r.value.cursor, "20");
      assert.equal(r.value.limit, 5);
    }
  });

  test(`db.companies.loadAll (${database}): an empty database gives empty lists`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await loadAllCompanies.execute({ cursor: null, limit: null }, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { companies: [], vehicles: [], services: [], cursor: null, limit: null } });
  });

  test(`db.companies.loadAll (${database}): more than one page of records is read in full`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    for (let i = 0; i < 230; i++) await addCompany(ports, { id: `c${String(i).padStart(3, "0")}`, name: `Company ${i}` });
    const r = await loadAllCompanies.execute({ cursor: null, limit: null }, { stripId: "s", ports });
    assert.equal(r.ok && r.value.companies.length, 230);
  });

  test(`db.companies.loadAll (${database}): a stored company with an unknown status is an internal error, not a crash`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await ports.database.write("companies").update("c1", { status: "banned" });
    const r = await loadAllCompanies.execute({ cursor: null, limit: null }, { stripId: "s", ports });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.error.kind, "unexpected");
  });
}
