import assert from "node:assert/strict";
import { test } from "node:test";
import type { Company } from "../../domain.ts";
import { EMPTY_VALUES } from "../../own.ts";
import { makeTestPorts } from "../../testing.ts";
import { presentOwnCompany } from "./companies.presentOwn.ts";

const base: Company = {
  id: "c1",
  name: "Kumasi Haulage",
  status: "verified",
  phones: ["0244000001"],
  email: "info@example.com",
  address: null,
  city: "Kumasi",
  region: "Ashanti",
  accountId: "a1",
  sourceUrl: null,
  sourceName: null,
  fetchedAt: null,
  source: null,
};

const run = async (company: Company | null) => {
  const { ports } = await makeTestPorts();
  return presentOwnCompany.execute({ company, vehicles: [], services: [] }, { stripId: "s", ports });
};

test("pure.companies.presentOwn: no company gives a blank, editable form and no tag", async () => {
  assert.deepEqual(await run(null), { ok: true, value: { exists: false, editable: true, tag: null, values: EMPTY_VALUES } });
});

const cases: Array<[Company["status"], string, boolean]> = [
  ["verified", "Verified", true],
  ["pending", "Pending", true],
  ["suspended", "Suspended", false],
  ["no_account", "No account", false],
];
for (const [status, tag, editable] of cases) {
  test(`pure.companies.presentOwn: a ${status} company has the tag ${tag} and is ${editable ? "" : "not "}editable`, async () => {
    const r = await run({ ...base, status });
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.deepEqual([r.value.exists, r.value.editable, r.value.tag], [true, editable, tag]);
      assert.equal(r.value.values.name, "Kumasi Haulage");
    }
  });
}

test("pure.companies.presentOwn: the view never holds the account id or the source marker", async () => {
  const r = await run({ ...base, source: "seed" });
  assert.equal(r.ok, true);
  const text = JSON.stringify(r);
  assert.equal(text.includes("accountId"), false);
  assert.equal(text.includes('"a1"'), false);
  assert.equal(text.includes("seed"), false);
});
