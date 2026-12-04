import assert from "node:assert/strict";
import { test } from "node:test";
import { readCompany } from "../../domain.ts";
import { addCompany, addService, addVehicle } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { loadCompanyDetails } from "./companies.loadDetails.ts";

for (const database of DATABASE_KINDS) {
  test(`db.companies.loadDetails (${database}): reads only the vehicles and services of that company`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await addCompany(ports, { id: "c2", name: "Beta" });
    await addVehicle(ports, { id: "v1", companyId: "c1", type: "van" });
    await addVehicle(ports, { id: "v2", companyId: "c2" });
    await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["food", "drugs"] });
    await addService(ports, { id: "s2", companyId: "c2" });
    const record = await ports.database.read("companies").get("c1");
    assert.equal(record.ok && record.value !== null, true);
    if (!record.ok || record.value === null) return;
    const r = await loadCompanyDetails.execute({ company: readCompany(record.value) }, { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.equal(r.value.company.id, "c1");
      assert.deepEqual(r.value.vehicles.map((v) => [v.id, v.type]), [["v1", "van"]]);
      assert.deepEqual(r.value.services.map((s) => [s.id, s.cargoTypes]), [["s1", ["food", "drugs"]]]);
    }
  });

  test(`db.companies.loadDetails (${database}): a company with nothing on file gets empty lists`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", status: "no_account", accountId: null });
    const record = await ports.database.read("companies").get("c1");
    if (!record.ok || record.value === null) throw new Error("missing");
    const r = await loadCompanyDetails.execute({ company: readCompany(record.value) }, { stripId: "s", ports });
    assert.equal(r.ok && r.value.vehicles.length + r.value.services.length, 0);
  });
}
