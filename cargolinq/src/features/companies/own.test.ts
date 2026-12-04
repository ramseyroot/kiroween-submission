import assert from "node:assert/strict";
import { test } from "node:test";
import type { Company, Service, Vehicle } from "./domain.ts";
import { EMPTY_VALUES, OwnViewSchema, formValuesOf } from "./own.ts";

const company: Company = {
  id: "c1",
  name: "Kumasi Haulage",
  status: "verified",
  phones: ["0244000001", "0244000002"],
  email: null,
  address: "Adum",
  city: "Kumasi",
  region: "Ashanti",
  accountId: "a1",
  sourceUrl: null,
  sourceName: null,
  fetchedAt: null,
  source: "seed",
};
const vehicle: Vehicle = { id: "v1", companyId: "c1", type: "truck", capacityKg: 8000, volumeM3: null, refrigerated: true };
const service: Service = { id: "s1", companyId: "c1", cargoTypes: ["tyres", "food"], regions: ["Ashanti"], priceRule: "GHS 5 per km" };

test("companies/own: a stored company becomes form text, with phones joined and a missing text empty", () => {
  assert.deepEqual(formValuesOf(company, [vehicle], [service]), {
    name: "Kumasi Haulage",
    phones: "0244000001, 0244000002",
    email: "",
    address: "Adum",
    city: "Kumasi",
    region: "Ashanti",
    vehicles: [{ type: "truck", capacityKg: "8000", volumeM3: "", refrigerated: true }],
    services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }],
  });
});

test("companies/own: numbers become text, and a volume is kept when there is one", () => {
  const values = formValuesOf(company, [{ ...vehicle, volumeM3: 42.5 }], []);
  assert.deepEqual(values.vehicles, [{ type: "truck", capacityKg: "8000", volumeM3: "42.5", refrigerated: true }]);
});

test("companies/own: the form values never carry the account id, the source marker or the source fields", () => {
  const text = JSON.stringify(formValuesOf({ ...company, sourceUrl: "https://example.org", sourceName: "Example", fetchedAt: "2026-12-01T00:00:00.000Z" }, [vehicle], [service]));
  for (const hidden of ["accountId", "a1", "seed", "example.org", "Example", "fetchedAt"]) assert.equal(text.includes(hidden), false, hidden);
});

test("companies/own: the empty form values are valid for the view and have no rows", () => {
  const view = OwnViewSchema.safeParse({ exists: false, editable: true, tag: null, values: EMPTY_VALUES });
  assert.equal(view.success, true);
  assert.deepEqual([EMPTY_VALUES.vehicles, EMPTY_VALUES.services], [[], []]);
});
