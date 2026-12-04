import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import type { RawProfile } from "../domain.ts";
import { EMPTY_VALUES } from "../own.ts";
import { addCompany, addService, addVehicle } from "../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { mineCompany } from "./companies.mine.strip.ts";
import { saveCompany } from "./companies.save.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`companies.mine [db ${database}]: ${name}`, () => body(database));
}

const breakDatabase = <P extends { database: object }>(ports: P): P => ({
  ...ports,
  database: {
    ...ports.database,
    read: (): never => {
      throw new Error("connection string: postgres://secret");
    },
  },
});

const raw: RawProfile = {
  name: "Kumasi Haulage",
  phones: "0244000001, 0244000002",
  email: "info@example.com",
  address: "Adum",
  city: "Kumasi",
  region: "Ashanti",
  vehicles: [
    { type: "truck", capacityKg: "8000", volumeM3: "40", refrigerated: false },
    { type: "van", capacityKg: "900", volumeM3: "", refrigerated: true },
  ],
  services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti", "Volta"], priceRule: "GHS 5 per km" }],
};

matrix("an account with no company gets a blank, editable form", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addCompany(ports, { id: "c1", name: "Other", accountId: "other" });
    const r = await runStrip(mineCompany, ports, { accountId: "a1" });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) assert.deepEqual(r.value, { exists: false, editable: true, tag: null, values: EMPTY_VALUES });
  } finally {
    cleanup();
  }
});

matrix("a company is read back with its vehicles and services, and another account's company is never returned", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addCompany(ports, { id: "c1", name: "Alpha Haulage", accountId: "a1", city: "Tema" });
    await addVehicle(ports, { id: "v1", companyId: "c1", type: "van", capacityKg: 1200 });
    await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["drugs"], regions: ["Greater Accra"] });
    await addCompany(ports, { id: "c2", name: "Beta Freight", accountId: "a2" });
    await addVehicle(ports, { id: "v2", companyId: "c2" });
    const r = await runStrip(mineCompany, ports, { accountId: "a1" });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.deepEqual([r.value.exists, r.value.editable, r.value.tag], [true, true, "Verified"]);
    assert.equal(r.value.values.name, "Alpha Haulage");
    assert.equal(r.value.values.city, "Tema");
    assert.deepEqual(r.value.values.vehicles, [{ type: "van", capacityKg: "1200", volumeM3: "", refrigerated: false }]);
    assert.deepEqual(r.value.values.services, [{ cargoTypes: ["drugs"], regions: ["Greater Accra"], priceRule: "GHS 5 per km" }]);
    assert.equal(JSON.stringify(r.value).includes("Beta"), false);
    assert.equal(JSON.stringify(r.value).includes("acct-"), false);
  } finally {
    cleanup();
  }
});

matrix("a pending company can be changed, and a suspended one, or one not on the platform, cannot", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addCompany(ports, { id: "c1", name: "Pending Ltd", accountId: "a1", status: "pending" });
    await addCompany(ports, { id: "c2", name: "Gone Ltd", accountId: "a2", status: "suspended" });
    await addCompany(ports, { id: "c3", name: "Listed Ltd", accountId: "a3", status: "no_account" });
    const expected: Array<[string, boolean, string]> = [["a1", true, "Pending"], ["a2", false, "Suspended"], ["a3", false, "No account"]];
    for (const [accountId, editable, tag] of expected) {
      const r = await runStrip(mineCompany, ports, { accountId });
      assert.equal(r.ok, true, accountId);
      if (r.ok) assert.deepEqual([r.value.exists, r.value.editable, r.value.tag], [true, editable, tag], accountId);
    }
  } finally {
    cleanup();
  }
});

matrix("the values go back through companies.save unchanged, so the stored company stays the same", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const first = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(first.ok, true, JSON.stringify(first));
    const read = await runStrip(mineCompany, ports, { accountId: "a1" });
    assert.equal(read.ok, true);
    if (!read.ok) return;
    assert.deepEqual(read.value.values.vehicles.map((v) => [v.type, v.capacityKg, v.volumeM3, v.refrigerated]), [["truck", "8000", "40", false], ["van", "900", "", true]]);
    const again = await runStrip(saveCompany, ports, { accountId: "a1", raw: read.value.values });
    assert.equal(again.ok, true, JSON.stringify(again));
    const second = await runStrip(mineCompany, ports, { accountId: "a1" });
    assert.equal(second.ok, true);
    if (second.ok) {
      assert.deepEqual(second.value.values, read.value.values);
      assert.equal(second.value.tag, "Pending");
    }
  } finally {
    cleanup();
  }
});

matrix("a database failure gives a generic message and never leaks its text", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(mineCompany, breakDatabase(ports), { accountId: "a1" });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.display.type, "generic");
      assert.equal(JSON.stringify(r.display).includes("secret"), false);
    }
  } finally {
    cleanup();
  }
});

matrix("an empty account id is refused and nothing is read", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(mineCompany, ports, { accountId: "" });
    assert.equal(r.ok, false);
  } finally {
    cleanup();
  }
});
