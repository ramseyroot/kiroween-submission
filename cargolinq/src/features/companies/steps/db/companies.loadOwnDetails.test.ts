import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompany } from "../../domain.ts";
import { addCompany, addService, addVehicle } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { loadOwnDetails } from "./companies.loadOwnDetails.ts";

for (const database of DATABASE_KINDS) {
  test(`db.companies.loadOwnDetails (${database}): with no company it reads nothing and returns empty lists`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await addVehicle(ports, { id: "v1", companyId: "c1" });
    const r = await loadOwnDetails.execute({ company: null }, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { company: null, vehicles: [], services: [] } });
  });

  test(`db.companies.loadOwnDetails (${database}): it reads only the vehicles and services of that company`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", accountId: "a1" });
    await addCompany(ports, { id: "c2", name: "Beta", accountId: "a2" });
    await addVehicle(ports, { id: "v1", companyId: "c1", type: "van" });
    await addVehicle(ports, { id: "v2", companyId: "c2" });
    await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["food"] });
    await addService(ports, { id: "s2", companyId: "c2" });
    const record = await ports.database.read("companies").get("c1");
    if (!record.ok || record.value === null) throw new Error("missing");
    const r = await loadOwnDetails.execute({ company: readCompany(record.value) }, { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.deepEqual(r.value.vehicles.map((v) => v.id), ["v1"]);
      assert.deepEqual(r.value.services.map((s) => s.id), ["s1"]);
    }
  });
}
