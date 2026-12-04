import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDirectory, readList, searchRecord } from "./directory.ts";
import { NO_FILTERS } from "./domain.ts";
import { addCompany, addSampleDirectory, addService, addVehicle } from "./test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "./testing.ts";

test("search/directory: a packed list reads back", () => {
  assert.deepEqual(readList(",tyres,food,"), ["tyres", "food"]);
  assert.deepEqual(readList(""), []);
  assert.deepEqual(readList(null), []);
});

test("search/directory: the row of a saved search has the filters and token counts and no typed text", () => {
  const row = searchRecord("s1", "a1", "ai", { ...NO_FILTERS, cargo: "tyres" }, { inputTokens: 30, outputTokens: 8 });
  assert.deepEqual(row, { id: "s1", accountId: "a1", kind: "ai", filters: '{"name":null,"cargo":"tyres","vehicle":null,"minKg":null,"region":null}', inputTokens: 30, outputTokens: 8 });
});

for (const database of DATABASE_KINDS) {
  test(`search/directory (${database}): the three companies collections are read into one small directory`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    const r = await loadDirectory((name) => ports.database.read(name));
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.equal(r.value.companies.length, 5);
    assert.equal(r.value.vehicles.length, 4);
    assert.deepEqual(r.value.services.find((s) => s.companyId === "c1")?.regions, ["Ashanti", "Bono"]);
    assert.equal(Object.keys(r.value.companies[0]!).sort().join(), "city,id,name,region,status");
  });

  test(`search/directory (${database}): more than one page of records is read in full`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    for (let i = 0; i < 230; i++) await addCompany(ports, { id: `c${String(i).padStart(3, "0")}`, name: `Company ${i}` });
    await addVehicle(ports, { id: "v1", companyId: "c000" });
    await addService(ports, { id: "s1", companyId: "c000" });
    const r = await loadDirectory((name) => ports.database.read(name));
    assert.equal(r.ok && r.value.companies.length, 230);
  });

  test(`search/directory (${database}): a stored company with an unknown status throws, so the step turns it into an internal error`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await ports.database.write("companies").update("c1", { status: "banned" });
    await assert.rejects(loadDirectory((name) => ports.database.read(name)));
  });
}
