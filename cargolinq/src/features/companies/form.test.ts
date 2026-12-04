import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../lib/strip.ts";
import { rawProfileOf, rowsFor } from "./form.ts";
import { saveCompany } from "./strips/companies.save.strip.ts";
import { makeTestPorts } from "./testing.ts";

const form = (entries: Array<[string, string]>): FormData => {
  const data = new FormData();
  for (const [k, v] of entries) data.append(k, v);
  return data;
};

const base: Array<[string, string]> = [
  ["name", "Kumasi Haulage"],
  ["phones", "0244000001"],
  ["email", ""],
  ["address", ""],
  ["city", "Kumasi"],
  ["region", "Ashanti"],
];

test("companies/form: rows left empty are skipped, and the fields are read as text", () => {
  const raw = rawProfileOf(
    form([
      ...base,
      ["vehicleType0", "truck"],
      ["vehicleCapacity0", "8000"],
      ["vehicleVolume0", ""],
      ["vehicleCold0", "on"],
      ["vehicleType1", ""],
      ["vehicleCapacity1", "123"],
      ["serviceCargo0", "tyres"],
      ["serviceCargo0", "food"],
      ["serviceRegions0", "Ashanti"],
      ["servicePrice0", "GHS 5 per km"],
    ]),
  );
  assert.equal(raw.name, "Kumasi Haulage");
  assert.deepEqual(raw.vehicles, [{ type: "truck", capacityKg: "8000", volumeM3: "", refrigerated: true }]);
  assert.deepEqual(raw.services, [{ cargoTypes: ["tyres", "food"], regions: ["Ashanti"], priceRule: "GHS 5 per km" }]);
});

test("companies/form: a missing field is empty text, and no rows give empty lists", () => {
  const raw = rawProfileOf(form([]));
  assert.equal(raw.name, "");
  assert.deepEqual(raw.vehicles, []);
  assert.deepEqual(raw.services, []);
});

test("companies/form: a form with an unknown region reaches the strip and is refused there", async () => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    const raw = rawProfileOf(form([...base.filter(([k]) => k !== "region"), ["region", "Atlantis"]]));
    const r = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(r.ok, false);
    if (!r.ok) assert.deepEqual(r.display, { type: "toast", message: "Please check the region." });
  } finally {
    cleanup();
  }
});

test("companies/form: a whole good form saves a company for the account", async () => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    const raw = rawProfileOf(form([...base, ["vehicleType0", "van"], ["vehicleCapacity0", "900"], ["serviceCargo0", "food"], ["serviceRegions0", "Ashanti"], ["serviceRegions0", "Volta"]]));
    const r = await runStrip(saveCompany, ports, { accountId: "a1", raw });
    assert.equal(r.ok, true, JSON.stringify(r));
  } finally {
    cleanup();
  }
});

test("companies/form: the rows shown are one more than the company has, between the limits", () => {
  assert.equal(rowsFor(0, 3, 20), 3);
  assert.equal(rowsFor(1, 3, 20), 3);
  assert.equal(rowsFor(2, 3, 20), 3);
  assert.equal(rowsFor(3, 3, 20), 4);
  assert.equal(rowsFor(6, 3, 20), 7);
  assert.equal(rowsFor(19, 3, 20), 20);
  assert.equal(rowsFor(20, 3, 20), 20);
  assert.equal(rowsFor(0, 2, 10), 2);
  assert.equal(rowsFor(10, 2, 10), 10);
});

test("companies/form: the form reads as many rows as it says it sent, and skips empty ones", () => {
  const entries: Array<[string, string]> = [...base, ["vehicleRows", "7"], ["serviceRows", "4"]];
  entries.push(["vehicleType6", "van"], ["vehicleCapacity6", "900"], ["serviceCargo3", "food"], ["serviceRegions3", "Volta"]);
  const raw = rawProfileOf(form(entries));
  assert.deepEqual(raw.vehicles, [{ type: "van", capacityKg: "900", volumeM3: "", refrigerated: false }]);
  assert.deepEqual(raw.services, [{ cargoTypes: ["food"], regions: ["Volta"], priceRule: "" }]);
});

test("companies/form: without a row count the form reads 3 vehicle rows and 2 service rows", () => {
  const raw = rawProfileOf(form([...base, ["vehicleType3", "van"], ["vehicleCapacity3", "900"], ["serviceCargo2", "food"], ["vehicleType2", "truck"], ["vehicleCapacity2", "5000"]]));
  assert.deepEqual(raw.vehicles.map((v) => v.type), ["truck"]);
  assert.deepEqual(raw.services, []);
});

test("companies/form: a bad row count falls back, and a count above the limit is cut to it", () => {
  for (const bad of ["abc", "-4", "0", "", "1.5", "99999"]) {
    const raw = rawProfileOf(form([...base, ["vehicleRows", bad], ["vehicleType5", "van"], ["vehicleCapacity5", "900"], ["vehicleType1", "truck"], ["vehicleCapacity1", "5000"]]));
    const expected = bad === "99999" ? ["truck", "van"] : ["truck"];
    assert.deepEqual(raw.vehicles.map((v) => v.type), expected, bad);
  }
  const high = rawProfileOf(form([...base, ["vehicleRows", "500"], ["vehicleType19", "van"], ["vehicleCapacity19", "900"], ["vehicleType20", "truck"], ["vehicleCapacity20", "5000"]]));
  assert.deepEqual(high.vehicles.map((v) => v.type), ["van"], "row 21 is cut off");
});

test("companies/form: a company with five vehicles keeps all five through a save", async () => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    const entries: Array<[string, string]> = [...base, ["vehicleRows", "6"]];
    for (let i = 0; i < 5; i++) entries.push([`vehicleType${i}`, "van"], [`vehicleCapacity${i}`, String(900 + i)]);
    const saved = await runStrip(saveCompany, ports, { accountId: "a1", raw: rawProfileOf(form(entries)) });
    assert.equal(saved.ok, true, JSON.stringify(saved));
    const rows = await ports.database.read("vehicles").list();
    assert.equal(rows.ok && rows.value.items.length, 5);
  } finally {
    cleanup();
  }
});
