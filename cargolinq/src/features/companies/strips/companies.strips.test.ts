import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import type { RawProfile } from "../domain.ts";
import { addCompany, addService, addVehicle } from "../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { getCompany } from "./companies.get.strip.ts";
import { listCompanies } from "./companies.list.strip.ts";
import { saveCompany } from "./companies.save.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`${name} [db ${database}]`, () => body(database));
}

const raw: RawProfile = {
  name: "Kumasi Haulage",
  phones: "0244000001",
  email: "info@example.com",
  address: "Adum",
  city: "Kumasi",
  region: "Ashanti",
  vehicles: [{ type: "truck", capacityKg: "8000", volumeM3: "", refrigerated: false }],
  services: [{ cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }],
};

/** A database that throws, with a message that must never reach the user. */
const breakDatabase = <P extends { database: object }>(ports: P): P => ({
  ...ports,
  database: {
    ...ports.database,
    read: (): never => {
      throw new Error("connection string: postgres://secret");
    },
    write: (): never => {
      throw new Error("connection string: postgres://secret");
    },
    batch: (): never => {
      throw new Error("connection string: postgres://secret");
    },
  },
});

async function seeded(database: DatabaseKind) {
  const made = await makeTestPorts({ database });
  const { ports } = made;
  await addCompany(ports, { id: "c1", name: "Zeta Haulage" });
  await addCompany(ports, { id: "c2", name: "Alpha Movers", status: "no_account", accountId: null });
  await addCompany(ports, { id: "c3", name: "Beta Freight" });
  await addVehicle(ports, { id: "v1", companyId: "c1" });
  await addService(ports, { id: "s1", companyId: "c1", cargoTypes: ["tyres"], priceRule: "GHS 9 per km" });
  return made;
}

// ---------------------------------------------------------------------------
// companies.list

matrix("companies.list: success gives a page with verified first", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(listCompanies, ports, { cursor: null, limit: null });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.deepEqual(r.value.items.map((c) => c.name), ["Beta Freight", "Zeta Haulage", "Alpha Movers"]);
      assert.equal(r.value.total, 3);
      assert.equal(r.value.items[2]!.tag, "No account");
    }
  } finally {
    cleanup();
  }
});

matrix("companies.list: a bad cursor is a toast", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(listCompanies, ports, { cursor: "zzz", limit: null });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, "validation");
      assert.deepEqual(r.display, { type: "toast", message: "That page link is not valid." });
    }
  } finally {
    cleanup();
  }
});

matrix("companies.list: a database failure gives a generic message and never leaks its text", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(listCompanies, breakDatabase(ports), { cursor: null, limit: null });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.display.type, "generic");
      assert.equal(JSON.stringify(r.display).includes("secret"), false);
    }
  } finally {
    cleanup();
  }
});

// ---------------------------------------------------------------------------
// companies.get

matrix("companies.get: success gives the public view with vehicles and services", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(getCompany, ports, { id: "c1" });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.equal(r.value.name, "Zeta Haulage");
      assert.equal(r.value.tag, "Verified");
      assert.equal(r.value.vehicles.length, 1);
      assert.equal(r.value.services[0]?.priceRule, "GHS 9 per km");
    }
  } finally {
    cleanup();
  }
});

matrix("companies.get: a company that is not on the platform shows contact and source, with no price rule", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    await addVehicle(ports, { id: "v2", companyId: "c2" });
    await addService(ports, { id: "s2", companyId: "c2", priceRule: "SHOULD NOT SHOW" });
    const r = await runStrip(getCompany, ports, { id: "c2" });
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.value.tag, "No account");
      assert.equal(r.value.source?.name, "Example directory");
      assert.deepEqual(r.value.services, []);
      assert.equal(JSON.stringify(r.value).includes("SHOULD NOT SHOW"), false);
    }
  } finally {
    cleanup();
  }
});

matrix("companies.get: an unknown company is a toast", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(getCompany, ports, { id: "nope" });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, "not_found");
      assert.deepEqual(r.display, { type: "toast", message: "We could not find that company." });
    }
  } finally {
    cleanup();
  }
});

matrix("companies.get: a database failure gives a generic message", async (database) => {
  const { ports, cleanup } = await seeded(database);
  try {
    const r = await runStrip(getCompany, breakDatabase(ports), { id: "c1" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.display.type, "generic");
  } finally {
    cleanup();
  }
});

// ---------------------------------------------------------------------------
// companies.save

matrix("companies.save: a first save creates a pending company for the account", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.equal(r.value.created, true);
    const stored = await ports.database.read("companies").get(r.value.companyId);
    assert.equal(stored.ok && stored.value?.status, "pending");
    assert.equal(stored.ok && stored.value?.accountId, "a1");
    const again = await runStrip(saveCompany, ports, { accountId: "a1", raw: { ...raw, city: "Tema" } });
    assert.equal(again.ok && again.value.created, false);
    assert.equal(again.ok && again.value.companyId, r.value.companyId);
  } finally {
    cleanup();
  }
});

matrix("companies.save: a field that is not valid is a toast, and nothing is written", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(saveCompany, ports, { accountId: "a1", raw: { ...raw, region: "Atlantis" } });
    assert.equal(r.ok, false);
    if (!r.ok) assert.deepEqual(r.display, { type: "toast", message: "Please check the region." });
    const list = await ports.database.read("companies").list();
    assert.equal(list.ok && list.value.items.length, 0);
  } finally {
    cleanup();
  }
});

matrix("companies.save: a name that is taken is a toast, and a suspended company cannot save", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addCompany(ports, { id: "c1", name: "Kumasi Haulage", accountId: "other" });
    const taken = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(taken.ok, false);
    if (!taken.ok) assert.deepEqual(taken.display, { type: "toast", message: "A company with that name is already listed. Please choose another name." });
    await addCompany(ports, { id: "c2", name: "Suspended Ltd", accountId: "a2", status: "suspended" });
    const suspended = await runStrip(saveCompany, ports, { accountId: "a2", raw: { ...raw, name: "New Name" } });
    assert.equal(suspended.ok, false);
    if (!suspended.ok) assert.deepEqual(suspended.display, { type: "toast", message: "You cannot change this company." });
  } finally {
    cleanup();
  }
});

matrix("companies.save: an account cannot change another account's company, and cannot set its own status", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addCompany(ports, { id: "c1", name: "Other Haulage", accountId: "other" });
    const r = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(r.ok && r.value.created, true);
    const other = await ports.database.read("companies").get("c1");
    assert.equal(other.ok && other.value?.name, "Other Haulage");
    const own = await runStrip(saveCompany, ports, { accountId: "a1", raw: { ...raw, name: "Kumasi Haulage Ltd" } });
    assert.equal(own.ok, true);
    const stored = await ports.database.read("companies").findBy("accountId", "a1");
    assert.equal(stored.ok && stored.value[0]?.status, "pending");
  } finally {
    cleanup();
  }
});

matrix("companies.save: a database failure gives a generic message and never leaks its text", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    const r = await runStrip(saveCompany, breakDatabase(ports), { accountId: "a1", raw });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.display.type, "generic");
      assert.equal(JSON.stringify(r.display).includes("secret"), false);
    }
  } finally {
    cleanup();
  }
});
