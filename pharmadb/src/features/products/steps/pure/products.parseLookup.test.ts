import assert from "node:assert/strict";
import { test } from "node:test";
import { makeTestPorts } from "../../testing.ts";
import { parseLookup } from "./products.parseLookup.ts";

const run = async (country: string, regNo: string) => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    return await parseLookup.execute({ country, regNo }, { stripId: "s", ports });
  } finally {
    cleanup();
  }
};

test("pure.products.parseLookup: table", async () => {
  const good: [string, string, string][] = [
    ["NG", "A4-1001", "ng-a41001"],
    ["ng", "a4 1001", "ng-a41001"],
    [" gh ", "FDA/DR 23-0101", "gh-fdadr230101"],
  ];
  for (const [country, regNo, id] of good) {
    const r = await run(country, regNo);
    assert.equal(r.ok && r.value.id, id, `${country} ${regNo}`);
  }
});

test("pure.products.parseLookup: bad country names the allowed values", async () => {
  const r = await run("US", "A4-1001");
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(r.error.kind, "validation");
  assert.equal(r.error.audience, "user");
  if (r.error.audience === "user") assert.match(r.error.userMessage ?? "", /NG, GH/);
});

test("pure.products.parseLookup: empty or too long number", async () => {
  for (const regNo of ["", " - ", "a".repeat(61)]) {
    const r = await run("NG", regNo);
    assert.equal(!r.ok && r.error.kind, "validation", regNo);
  }
});
