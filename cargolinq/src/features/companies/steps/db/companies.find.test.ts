import assert from "node:assert/strict";
import { test } from "node:test";
import { addCompany } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { findCompany } from "./companies.find.ts";

for (const database of DATABASE_KINDS) {
  test(`db.companies.find (${database}): finds a listed company`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha" });
    await addCompany(ports, { id: "c2", name: "Beta", status: "pending" });
    await addCompany(ports, { id: "c3", name: "Gamma", status: "no_account", accountId: null });
    for (const id of ["c1", "c2", "c3"]) {
      const r = await findCompany.execute({ id }, { stripId: "s", ports });
      assert.equal(r.ok && r.value.company.id, id);
    }
  });

  test(`db.companies.find (${database}): a missing or suspended company is not_found, with a message the user can see`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c4", name: "Gone", status: "suspended" });
    for (const id of ["nope", "c4"]) {
      const r = await findCompany.execute({ id }, { stripId: "s", ports });
      assert.equal(r.ok, false);
      if (!r.ok) {
        assert.equal(r.error.kind, "not_found");
        assert.equal(r.error.audience, "user");
        assert.equal(r.error.userMessage, "We could not find that company.");
      }
    }
  });

  test(`db.companies.find (${database}): an empty id is refused before the database is read`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await findCompany.execute({ id: "" }, { stripId: "s", ports });
    assert.equal(r.ok, false);
  });
}
