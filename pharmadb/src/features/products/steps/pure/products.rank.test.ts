import assert from "node:assert/strict";
import { test } from "node:test";
import type { ProductView } from "../../domain.ts";
import { makeTestPorts } from "../../testing.ts";
import { rankProducts } from "./products.rank.ts";

const product = (id: string, name: string, extra: Partial<ProductView> = {}): ProductView => ({
  id,
  country: "NG",
  regNo: id,
  name,
  category: "drug",
  synonym: null,
  categoryId: null,
  ingredients: null,
  form: null,
  strength: null,
  roa: null,
  applicant: null,
  approvedOn: null,
  expiresOn: null,
  status: "active",
  source: "nafdac",
  sourceUrl: "https://example.test/",
  fetchedAt: "2026-12-03T00:00:00.000Z",
  tlsVerified: true,
  ...extra,
});

const run = async (input: { words: string[]; aliasWords?: string[]; exactIds?: string[]; candidates: ProductView[] }) => {
  const { ports, cleanup } = await makeTestPorts();
  try {
    return await rankProducts.execute({ aliasWords: [], exactIds: [], ...input }, { stripId: "s", ports });
  } finally {
    cleanup();
  }
};

test("pure.products.rank: same word beats a one-mistake word, and names beat nothing", async () => {
  const r = await run({
    words: ["paracetamol"],
    candidates: [product("b", "Paracetmol Syrup"), product("a", "Paracetamol Tablets"), product("c", "Zinc Tablets")],
  });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.deepEqual(r.value.results.map((x) => [x.id, x.score, x.matchedOn]), [
    ["a", 100, "name"],
    ["b", 80, "name"],
  ]);
});

test("pure.products.rank: a short word matches only by prefix", async () => {
  const r = await run({ words: ["pa"], candidates: [product("a", "Palm Oil"), product("b", "Zinc"), product("c", "Spam")] });
  assert.deepEqual(r.ok && r.value.results.map((x) => x.id), ["a"]);
});

test("pure.products.rank: brand names and ingredients count, and say where they matched", async () => {
  const r = await run({
    words: ["panadol"],
    candidates: [product("a", "Paracetamol", { synonym: "Panadol" }), product("b", "Zeta Other", { ingredients: "Panadol" })],
  });
  assert.deepEqual(r.ok && r.value.results.map((x) => [x.id, x.matchedOn]), [["a", "synonym"], ["b", "ingredients"]]);
});

test("pure.products.rank: an alias word matches at 90 and says alias", async () => {
  const r = await run({ words: ["acetaminophen"], aliasWords: ["paracetamol"], candidates: [product("a", "Paracetamol Tablets")] });
  assert.deepEqual(r.ok && r.value.results.map((x) => [x.id, x.score, x.matchedOn]), [["a", 90, "alias"]]);
});

test("pure.products.rank: the reg number match scores 1000 and is first", async () => {
  const r = await run({ words: ["zinc"], exactIds: ["x"], candidates: [product("a", "Zinc Tablets"), product("x", "Other Thing")] });
  assert.deepEqual(r.ok && r.value.results.map((x) => [x.id, x.score, x.matchedOn]), [["x", 1000, "regNo"], ["a", 100, "name"]]);
});

test("pure.products.rank: two words average, and a missing word lowers the score", async () => {
  const r = await run({
    words: ["paracetamol", "syrup"],
    candidates: [product("a", "Paracetamol Syrup"), product("b", "Paracetamol Tablets")],
  });
  assert.deepEqual(r.ok && r.value.results.map((x) => [x.id, x.score]), [["a", 100], ["b", 50]]);
});

test("pure.products.rank: ties go by name, and no more than 20 come back", async () => {
  const many = Array.from({ length: 25 }, (_, i) => product(`p${String(i).padStart(2, "0")}`, `Zinc ${String.fromCharCode(97 + (i % 26))}`));
  const r = await run({ words: ["zinc"], candidates: many });
  assert.equal(r.ok && r.value.results.length, 20);
  assert.deepEqual(r.ok && r.value.results.slice(0, 2).map((x) => x.name), ["Zinc a", "Zinc b"]);
});

test("pure.products.rank: no match is an empty list", async () => {
  const r = await run({ words: ["qqqqqq"], candidates: [product("a", "Zinc")] });
  assert.deepEqual(r.ok && r.value.results, []);
  const none = await run({ words: [], candidates: [product("a", "Zinc")] });
  assert.deepEqual(none.ok && none.value.results, []);
});
