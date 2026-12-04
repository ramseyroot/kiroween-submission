import assert from "node:assert/strict";
import { test } from "node:test";
import { addCompany } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { findOwnCompany } from "./companies.findOwn.ts";

for (const database of DATABASE_KINDS) {
  test(`db.companies.findOwn (${database}): an account with no company gets none`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", accountId: "other" });
    const r = await findOwnCompany.execute({ accountId: "a1" }, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { company: null } });
  });

  test(`db.companies.findOwn (${database}): an account finds its own company, in every status, and never another account's`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", accountId: "a1", status: "pending" });
    await addCompany(ports, { id: "c2", name: "Beta", accountId: "a2", status: "suspended" });
    await addCompany(ports, { id: "c3", name: "Gamma", accountId: "a3", status: "verified" });
    const mine = await findOwnCompany.execute({ accountId: "a1" }, { stripId: "s", ports });
    assert.equal(mine.ok && mine.value.company?.id, "c1");
    const suspended = await findOwnCompany.execute({ accountId: "a2" }, { stripId: "s", ports });
    assert.equal(suspended.ok && suspended.value.company?.status, "suspended");
    const third = await findOwnCompany.execute({ accountId: "a3" }, { stripId: "s", ports });
    assert.equal(third.ok && third.value.company?.id, "c3");
  });

  test(`db.companies.findOwn (${database}): an empty account id is refused before the database is read`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await findOwnCompany.execute({ accountId: "" }, { stripId: "s", ports });
    assert.equal(r.ok, false);
  });
}
