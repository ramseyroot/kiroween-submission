import assert from "node:assert/strict";
import { test } from "node:test";
import type { Company, Service, Vehicle } from "../../domain.ts";
import { makeTestPorts } from "../../testing.ts";
import { presentCompany } from "./companies.present.ts";

const base: Company = {
  id: "c1",
  name: "Kumasi Haulage",
  status: "verified",
  phones: ["0244000001"],
  email: "info@example.com",
  address: "Adum",
  city: "Kumasi",
  region: "Ashanti",
  accountId: "a1",
  sourceUrl: null,
  sourceName: null,
  fetchedAt: null,
  source: null,
};
const vehicles: Vehicle[] = [
  { id: "v1", companyId: "c1", type: "truck", capacityKg: 8000, volumeM3: 40, refrigerated: false },
  { id: "v2", companyId: "other", type: "van", capacityKg: 900, volumeM3: null, refrigerated: false },
];
const services: Service[] = [
  { id: "s1", companyId: "c1", cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "GHS 5 per km" },
  { id: "s2", companyId: "other", cargoTypes: ["food"], regions: ["Volta"], priceRule: "x" },
];

const run = async (company: Company) => {
  const { ports } = await makeTestPorts();
  return presentCompany.execute({ company, vehicles, services }, { stripId: "s", ports });
};

test("pure.companies.present: a verified company shows its own vehicles and services, with a tag and no company id inside them", async () => {
  const r = await run(base);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.tag, "Verified");
  assert.deepEqual(r.value.vehicles, [{ id: "v1", type: "truck", capacityKg: 8000, volumeM3: 40, refrigerated: false }]);
  assert.deepEqual(r.value.services, [{ id: "s1", cargoTypes: ["tyres"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }]);
  assert.equal(r.value.source, null);
  assert.equal(JSON.stringify(r.value).includes("accountId"), false);
});

test("pure.companies.present: a company that is not on the platform shows contact and source only", async () => {
  const noAccount: Company = { ...base, status: "no_account", accountId: null, sourceUrl: "https://example.org/list", sourceName: "Example directory", fetchedAt: "2026-12-01T00:00:00.000Z" };
  const r = await run(noAccount);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.tag, "No account");
  assert.deepEqual(r.value.vehicles, []);
  assert.deepEqual(r.value.services, []);
  assert.deepEqual(r.value.source, { url: "https://example.org/list", name: "Example directory", fetchedAt: "2026-12-01T00:00:00.000Z" });
  assert.deepEqual(r.value.phones, ["0244000001"]);
});

test("pure.companies.present: a pending company is tagged Pending", async () => {
  const r = await run({ ...base, status: "pending" });
  assert.equal(r.ok && r.value.tag, "Pending");
});
