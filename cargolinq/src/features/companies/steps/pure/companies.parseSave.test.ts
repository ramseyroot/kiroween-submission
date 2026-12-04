import assert from "node:assert/strict";
import { test } from "node:test";
import type { RawProfile } from "../../domain.ts";
import { makeTestPorts } from "../../testing.ts";
import { parseCompanySave } from "./companies.parseSave.ts";

const raw: RawProfile = {
  name: "  Kumasi Haulage ",
  phones: "0244000001, +233 24 400 0002\n",
  email: "info@example.com",
  address: "",
  city: " Kumasi ",
  region: "Ashanti",
  vehicles: [{ type: "truck", capacityKg: "8000", volumeM3: "", refrigerated: true }],
  services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti"], priceRule: " GHS 5 per km " }],
};

const run = async (over: Partial<RawProfile>, accountId = "a1") => {
  const { ports } = await makeTestPorts();
  return parseCompanySave.execute({ accountId, raw: { ...raw, ...over } }, { stripId: "s", ports });
};

test("pure.companies.parseSave: the text is trimmed, split and turned into numbers and nulls", async () => {
  const r = await run({});
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.accountId, "a1");
  assert.deepEqual(r.value.profile, {
    name: "Kumasi Haulage",
    phones: ["0244000001", "+233 24 400 0002"],
    email: "info@example.com",
    address: null,
    city: "Kumasi",
    region: "Ashanti",
    vehicles: [{ type: "truck", capacityKg: 8000, volumeM3: null, refrigerated: true }],
    services: [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }],
  });
});

test("pure.companies.parseSave: a blank email is allowed, and the result has no status", async () => {
  const r = await run({ email: "   " });
  assert.equal(r.ok && r.value.profile.email, null);
  assert.equal(r.ok && "status" in r.value.profile, false);
});

const bad: Array<[string, Partial<RawProfile>, string]> = [
  ["a blank name", { name: "  " }, "Please check the company name."],
  ["no phone", { phones: "" }, "Please check the phone numbers."],
  ["a bad phone", { phones: "call me" }, "Please check the phone numbers."],
  ["a bad email", { email: "nope" }, "Please check the email."],
  ["a blank city", { city: "" }, "Please check the city."],
  ["an unknown region", { region: "Atlantis" }, "Please check the region."],
  ["a vehicle with text for a capacity", { vehicles: [{ type: "truck", capacityKg: "lots", volumeM3: "", refrigerated: false }] }, "Please check the vehicles."],
  ["a vehicle of an unknown type", { vehicles: [{ type: "boat", capacityKg: "100", volumeM3: "", refrigerated: false }] }, "Please check the vehicles."],
  ["a service with no cargo type", { services: [{ cargoTypes: [], regions: ["Ashanti"], priceRule: "" }] }, "Please check the services."],
  ["a service with an unknown cargo type", { services: [{ cargoTypes: ["guns"], regions: ["Ashanti"], priceRule: "" }] }, "Please check the services."],
  ["a price rule over 300 characters", { services: [{ cargoTypes: ["food"], regions: ["Ashanti"], priceRule: "x".repeat(301) }] }, "Please check the services."],
];
for (const [label, over, message] of bad) {
  test(`pure.companies.parseSave: ${label} is a validation error that names the field`, async () => {
    const r = await run(over);
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.error.kind, "validation");
      assert.equal(r.error.audience, "user");
      assert.equal(r.error.userMessage, message);
    }
  });
}

test("pure.companies.parseSave: the error message never repeats what was typed", async () => {
  const r = await run({ email: "secret-value-123" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(JSON.stringify(r.error).includes("secret-value-123"), false);
});
