import assert from "node:assert/strict";
import { test } from "node:test";
import { makeTestPorts } from "../../testing.ts";
import { parseSearch } from "./products.parseSearch.ts";

const run = async (input: { q: string; country?: string | null; category?: string | null }) => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    return await parseSearch.execute(input, { stripId: "s", ports });
  } finally {
    cleanup();
  }
};

test("pure.products.parseSearch: cleans the text and works out words, reg key and pieces", async () => {
  const r = await run({ q: "  Paracétamol  A4-1001 ", country: "NG" });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.searchText, "paracetamol a4 1001");
  assert.deepEqual(r.value.words, ["paracetamol", "a4", "1001"]);
  assert.equal(r.value.regKey, "paracetamola41001");
  assert.equal(r.value.country, "NG");
  assert.equal(r.value.category, null);
  assert.ok(r.value.trigrams.includes("par"));
});

test("pure.products.parseSearch: reg number form", async () => {
  for (const q of ["a4-1001", "A4 1001", "a41001"]) {
    const r = await run({ q, country: "NG" });
    assert.equal(r.ok && r.value.regKey, "a41001", q);
  }
});

test("pure.products.parseSearch: country and category are read in any case", async () => {
  const r = await run({ q: "soap", country: " gh ", category: "Cosmetic" });
  assert.equal(r.ok && r.value.country, "GH");
  assert.equal(r.ok && r.value.category, "cosmetic");
  const blankCategory = await run({ q: "soap", country: "NG", category: "" });
  assert.equal(blankCategory.ok && blankCategory.value.category, null);
});

test("pure.products.parseSearch: a query under 3 letters has no pieces", async () => {
  const r = await run({ q: "pa", country: "NG" });
  assert.equal(r.ok && r.value.trigrams.length, 0);
});

test("pure.products.parseSearch: a search must name one country (NG or GH), never both", async () => {
  for (const country of [undefined, null, "", "  ", "KE", "NG,GH", "all"]) {
    const r = await run({ q: "soap", country });
    assert.equal(r.ok, false, String(country));
    if (r.ok) continue;
    assert.equal(r.error.kind, "validation");
    assert.equal(r.error.audience, "user");
    if (r.error.audience === "user") assert.match(r.error.userMessage ?? "", /NG, GH/);
  }
});

test("pure.products.parseSearch: other errors", async () => {
  const cases: [string, { q: string; country: string; category?: string }][] = [
    ["empty", { q: "", country: "NG" }],
    ["blanks", { q: "   ", country: "NG" }],
    ["no letters or digits", { q: "--- ///", country: "NG" }],
    ["too long", { q: "a".repeat(101), country: "NG" }],
    ["bad category", { q: "soap", country: "NG", category: "toys" }],
  ];
  for (const [label, input] of cases) {
    const r = await run(input);
    assert.equal(r.ok, false, label);
    assert.equal(!r.ok && r.error.kind, "validation", label);
  }
  const ok100 = await run({ q: "a".repeat(100), country: "NG" });
  assert.equal(ok100.ok, true);
});
