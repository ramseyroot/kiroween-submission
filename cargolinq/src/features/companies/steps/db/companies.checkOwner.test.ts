import assert from "node:assert/strict";
import { test } from "node:test";
import type { CheckedSave } from "../../domain.ts";
import { addCompany } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { checkCompanyOwner } from "./companies.checkOwner.ts";

const profile: CheckedSave["profile"] = { name: "Alpha", phones: ["0244000001"], email: null, address: null, city: "Accra", region: "Greater Accra", vehicles: [], services: [] };
const request = (accountId: string): CheckedSave => ({ accountId, profile });

for (const database of DATABASE_KINDS) {
  test(`db.companies.checkOwner (${database}): an account with no company gets none, so the save creates one`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await checkCompanyOwner.execute(request("a1"), { stripId: "s", ports });
    assert.equal(r.ok && r.value.existing, null);
    assert.equal(r.ok && r.value.accountId, "a1");
  });

  test(`db.companies.checkOwner (${database}): an account finds its own company and never another one`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", accountId: "a1" });
    await addCompany(ports, { id: "c2", name: "Beta", accountId: "a2" });
    const first = await checkCompanyOwner.execute(request("a1"), { stripId: "s", ports });
    assert.equal(first.ok && first.value.existing?.id, "c1");
    const other = await checkCompanyOwner.execute(request("a3"), { stripId: "s", ports });
    assert.equal(other.ok && other.value.existing, null);
  });

  test(`db.companies.checkOwner (${database}): a suspended company, or one not on the platform, is forbidden`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addCompany(ports, { id: "c1", name: "Alpha", accountId: "a1", status: "suspended" });
    await addCompany(ports, { id: "c2", name: "Beta", accountId: "a2", status: "no_account" });
    for (const accountId of ["a1", "a2"]) {
      const r = await checkCompanyOwner.execute(request(accountId), { stripId: "s", ports });
      assert.equal(r.ok, false, accountId);
      if (!r.ok) {
        assert.equal(r.error.kind, "forbidden");
        assert.equal(r.error.audience, "user");
        assert.equal(r.error.userMessage, "You cannot change this company.");
      }
    }
  });

  test(`db.companies.checkOwner (${database}): an empty account id is refused`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await checkCompanyOwner.execute(request(""), { stripId: "s", ports });
    assert.equal(r.ok, false);
  });
}
