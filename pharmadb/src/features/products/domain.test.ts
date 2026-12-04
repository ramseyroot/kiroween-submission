import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED_ALIASES, SEED_PRODUCTS } from "./seed-data.ts";
import {
  allowedEdits,
  collections,
  GREENBOOK_LINKED,
  GREENBOOK_PRODUCT_FIELDS,
  GREENBOOK_SKIPPED,
  NAFDAC_APPLICANTS,
  NAFDAC_CATEGORIES,
  NAFDAC_FORMS,
  NAFDAC_INGREDIENTS,
  NAFDAC_PRODUCTS,
  NAFDAC_ROUTES,
  SCRAPE_RUNS,
  SCRAPE_STATE,
  cleanText,
  editDistance,
  FOUND_MESSAGE,
  NOT_FOUND_MESSAGE,
  ProductInputSchema,
  productId,
  regKeyOf,
  trigramsOf,
  wordsOf,
} from "./domain.ts";

test("cleanText: lower case, no accents, single spaces", () => {
  assert.equal(cleanText("  Paracétamol   500MG-Tablets "), "paracetamol 500mg tablets");
  assert.equal(cleanText(""), "");
});

test("regKeyOf: case, dashes, slashes and spaces do not matter", () => {
  assert.equal(regKeyOf("A4-1234"), "a41234");
  assert.equal(regKeyOf("a4 1234"), "a41234");
  assert.equal(regKeyOf("FDA/DR 23-0101"), "fdadr230101");
});

test("productId: country in lower case plus the reg key", () => {
  assert.equal(productId("NG", "a41234"), "ng-a41234");
});

test("trigramsOf: 3-letter pieces of words of 3 letters or more, sorted, no repeats", () => {
  assert.deepEqual(trigramsOf("para"), ["ara", "par"]);
  assert.deepEqual(trigramsOf("ab cde"), ["cde"]);
  assert.deepEqual(trigramsOf("aaaa"), ["aaa"]);
  assert.deepEqual(trigramsOf(""), []);
});

test("a one-letter slip shares pieces with the right word", () => {
  const right = new Set(trigramsOf("paracetamol"));
  const shared = trigramsOf("paracetmol").filter((t) => right.has(t));
  assert.ok(shared.length >= 5);
});

test("wordsOf: empty text has no words", () => {
  assert.deepEqual(wordsOf(""), []);
  assert.deepEqual(wordsOf("a b"), ["a", "b"]);
});

test("editDistance and allowedEdits", () => {
  assert.equal(editDistance("paracetmol", "paracetamol"), 1);
  assert.equal(editDistance("kitten", "sitting"), 3);
  assert.equal(editDistance("same", "same"), 0);
  assert.equal(allowedEdits("paracetamol"), 2);
  assert.equal(allowedEdits("flagyl"), 2);
  assert.equal(allowedEdits("dettol"), 2);
  assert.equal(allowedEdits("brufen"), 2);
  assert.equal(allowedEdits("tab"), 1);
});

test("the answer wording never says safe or fake", () => {
  for (const message of [FOUND_MESSAGE, NOT_FOUND_MESSAGE]) assert.doesNotMatch(message, /\b(safe|fake)\b/i);
});

test("seed data: 30 products, 15 per country, all valid, real source names, ids unique", () => {
  assert.equal(SEED_PRODUCTS.length, 30);
  assert.equal(SEED_PRODUCTS.filter((p) => p.country === "NG").length, 15);
  assert.equal(SEED_PRODUCTS.filter((p) => p.country === "GH").length, 15);
  for (const p of SEED_PRODUCTS) {
    assert.equal(ProductInputSchema.safeParse(p).success, true, `${p.country} ${p.regNo} is valid`);
    assert.equal(p.source, p.country === "NG" ? "nafdac" : "ghana-fda");
    assert.equal(p.tlsVerified, p.country === "NG");
  }
  const ids = SEED_PRODUCTS.map((p) => productId(p.country, regKeyOf(p.regNo)));
  assert.equal(new Set(ids).size, 30);
});

test("seed data: has a brand name, an expired and a withdrawn product, and an ingredient with an alias", () => {
  assert.ok(SEED_PRODUCTS.some((p) => p.synonym));
  assert.ok(SEED_PRODUCTS.some((p) => p.status === "expired"));
  assert.ok(SEED_PRODUCTS.some((p) => p.status === "withdrawn"));
  const terms = new Set(SEED_ALIASES.map((a) => a.term));
  assert.ok(SEED_PRODUCTS.some((p) => cleanText(p.ingredients ?? "").split(" ").some((w) => terms.has(w))));
});

test("seed aliases: 12, terms are single clean words and unique", () => {
  assert.equal(SEED_ALIASES.length, 12);
  const terms = SEED_ALIASES.map((a) => a.term);
  assert.equal(new Set(terms).size, 12);
  for (const a of SEED_ALIASES) {
    assert.equal(cleanText(a.term), a.term);
    assert.ok(!a.term.includes(" "));
  }
});

test("a product without a source link is rejected", () => {
  const first = SEED_PRODUCTS[0];
  assert.ok(first);
  const { sourceUrl: _omit, ...rest } = first;
  assert.equal(ProductInputSchema.safeParse(rest).success, false);
});

test("greenbook copy: every field in the recorded pages is stored, skipped on purpose, or a linked object", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const dir = new URL("./fixtures/greenbook/", import.meta.url);
  const known = new Set<string>([...GREENBOOK_PRODUCT_FIELDS, ...GREENBOOK_SKIPPED, ...Object.keys(GREENBOOK_LINKED)]);
  for (const file of readdirSync(dir)) {
    const page = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as { data: Record<string, unknown>[] };
    for (const row of page.data) {
      for (const key of Object.keys(row)) assert.ok(known.has(key), `${file}: ${key}`);
      for (const [name, link] of Object.entries(GREENBOOK_LINKED)) {
        const obj = row[name];
        if (obj === null || obj === undefined) continue;
        for (const key of Object.keys(obj as object)) assert.ok((link.fields as readonly string[]).includes(key), `${file}: ${name}.${key}`);
      }
    }
  }
});

test("greenbook copy: collection and field names fit the database rules", () => {
  const names = [NAFDAC_PRODUCTS, NAFDAC_INGREDIENTS, NAFDAC_FORMS, NAFDAC_ROUTES, NAFDAC_CATEGORIES, NAFDAC_APPLICANTS, SCRAPE_STATE, SCRAPE_RUNS];
  for (const c of names) {
    assert.match(c.name, /^[a-z][A-Za-z0-9_]*$/);
    for (const f of Object.keys(c.fields)) {
      assert.match(f, /^[a-z][A-Za-z0-9_]*$/, `${c.name}.${f}`);
      assert.ok(!["id", "createdat", "updatedat"].includes(f.toLowerCase()), `${c.name}.${f} is reserved`);
    }
  }
  assert.ok(collections.includes(NAFDAC_PRODUCTS));
});
