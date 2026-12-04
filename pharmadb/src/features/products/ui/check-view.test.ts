import assert from "node:assert/strict";
import { test } from "node:test";
import {
  badgeShape,
  CATEGORY_FILTER,
  categoryLabel,
  errorText,
  EXAMPLES,
  factsOf,
  matchLabel,
  MISS_TEXT,
  otherCountry,
  pageUrl,
  parsePageParams,
  readTime,
  retryState,
  SEARCH_TIPS,
  searchLabel,
  searchUrl,
  statusLabel,
  subtitleOf,
  summaryLine,
} from "./check-view.ts";
import { CATEGORIES as VIEW_CATEGORIES, MAX_QUERY_LENGTH as VIEW_MAX } from "./check-view.ts";
import { CATEGORIES, MAX_QUERY_LENGTH } from "../domain.ts";

test("the copied query limit and categories match the products domain", () => {
  assert.equal(VIEW_MAX, MAX_QUERY_LENGTH);
  assert.deepEqual([...VIEW_CATEGORIES], [...CATEGORIES]);
});

test("searchUrl: encodes spaces, slashes and symbols, and adds the category when set", () => {
  assert.equal(searchUrl({ country: "NG", q: "paracetamol 500mg" }), "/api/v1/public/search?country=NG&q=paracetamol%20500mg");
  assert.equal(searchUrl({ country: "GH", q: "FDA/DR 23-0101" }), "/api/v1/public/search?country=GH&q=FDA%2FDR%2023-0101");
  assert.equal(searchUrl({ country: "NG", q: "a&b=c#d" }), "/api/v1/public/search?country=NG&q=a%26b%3Dc%23d");
  assert.equal(searchUrl({ country: "GH", q: "panadol", category: "drug" }), "/api/v1/public/search?country=GH&q=panadol&category=drug");
});

const pages: [Parameters<typeof pageUrl>[0], string][] = [
  [{ country: "GH", q: " panadol " }, "/check?country=GH&q=panadol"],
  [{ country: "GH", q: "panadol", category: "drug" }, "/check?country=GH&q=panadol&category=drug"],
  [{ country: "NG", q: "" }, "/check"],
  [{ country: "GH", q: "  " }, "/check?country=GH"],
];
for (const [input, want] of pages) {
  test(`pageUrl(${JSON.stringify(input)}) is ${want}`, () => assert.equal(pageUrl(input), want));
}

test("parsePageParams: country, q and category from a URLSearchParams or a plain object", () => {
  assert.deepEqual(parsePageParams(new URLSearchParams("country=gh&q=panadol")), { country: "GH", q: "panadol", category: null });
  assert.deepEqual(parsePageParams({ country: "GH", q: ["a", "b"], category: "Drug" }), { country: "GH", q: "a", category: "drug" });
  assert.deepEqual(parsePageParams({}), { country: "NG", q: "", category: null });
  assert.deepEqual(parsePageParams({ country: "KE", q: " x ", category: "weapons" }), { country: "NG", q: "x", category: null });
  assert.equal(parsePageParams({ q: "a".repeat(300) }).q.length, 100);
});

test("pageUrl and parsePageParams round-trip", () => {
  for (const q of ["paracetmol", "A4-1001", "a&b c/d"]) {
    const url = new URL(pageUrl({ country: "GH", q, category: "food" }), "https://x.test");
    assert.deepEqual(parsePageParams(url.searchParams), { country: "GH", q, category: "food" });
  }
});

const statuses: [string, string, string][] = [
  ["active", "Active", "solid"],
  ["expired", "Expired", "outline"],
  ["withdrawn", "Withdrawn", "struck"],
  ["unknown", "Status unknown", "dashed"],
  ["anything else", "Status unknown", "dashed"],
];
for (const [status, label, shape] of statuses) {
  test(`status ${JSON.stringify(status)}: "${label}", ${shape} badge`, () => {
    assert.equal(statusLabel(status), label);
    assert.equal(badgeShape(status), shape);
  });
}

test("categories: labels and the filter list, All first", () => {
  assert.equal(categoryLabel("cosmetic"), "Cosmetic");
  assert.equal(categoryLabel("new-kind"), "new-kind");
  assert.deepEqual(CATEGORY_FILTER.map((c) => c.label), ["All", "Drug", "Food", "Cosmetic", "Device", "Other"]);
  assert.equal(CATEGORY_FILTER[0]!.value, null);
});

test("factsOf: only the facts the entry has, in a fixed order, the registration number in mono", () => {
  const full = { regNo: "A4-1001", applicant: "Emzor Ltd", form: "Tablet", strength: "500mg", approvedOn: "2023-01-15", expiresOn: "2028-01-14" };
  assert.deepEqual(factsOf(full).map((f) => f.label), ["Registration number", "Company", "Form", "Strength", "Approved", "Expires"]);
  assert.equal(factsOf(full)[0]!.mono, true);
  const sparse = { ...full, applicant: null, form: null, strength: " ", approvedOn: null };
  assert.deepEqual(factsOf(sparse), [{ label: "Registration number", value: "A4-1001", mono: true }, { label: "Expires", value: "2028-01-14" }]);
});

test("subtitleOf: common name first, then ingredients, else nothing", () => {
  assert.equal(subtitleOf({ synonym: "Panadol", ingredients: "Paracetamol" }), "Panadol");
  assert.equal(subtitleOf({ synonym: " ", ingredients: "Paracetamol 500mg" }), "Paracetamol 500mg");
  assert.equal(subtitleOf({ synonym: null, ingredients: null }), null);
});

const times: [string | null | undefined, string | null][] = [
  ["2026-12-03T14:10:00.000Z", "Read 3 Dec 2026, 14:10 UTC"],
  ["2026-01-09T03:05:59Z", "Read 9 Jan 2026, 03:05 UTC"],
  ["2026-12-03T23:30:00-02:00", "Read 4 Dec 2026, 01:30 UTC"],
  ["not a date", null],
  [null, null],
  [undefined, null],
];
for (const [input, want] of times) {
  test(`readTime(${JSON.stringify(input)}) is ${JSON.stringify(want)}`, () => assert.equal(readTime(input), want));
}

const matches: [string | undefined, string | null][] = [
  ["regNo", "registration number"],
  ["name", "product name"],
  ["synonym", "common name"],
  ["ingredients", "ingredient"],
  ["alias", "brand or alias"],
  ["other", null],
  [undefined, null],
];
for (const [input, want] of matches) {
  test(`matchLabel(${JSON.stringify(input)}) is ${JSON.stringify(want)}`, () => assert.equal(matchLabel(input), want));
}

test("summaryLine, searchLabel and otherCountry name the register", () => {
  assert.equal(summaryLine(4, "GH"), "4 results in the Ghana FDA register");
  assert.equal(summaryLine(1, "NG"), "1 result in the NAFDAC Greenbook");
  assert.equal(summaryLine(0, "NG"), "0 results in the NAFDAC Greenbook");
  assert.equal(searchLabel("GH"), "Search the Ghana FDA register");
  assert.equal(searchLabel("NG"), "Search the NAFDAC Greenbook register");
  assert.equal(otherCountry("NG"), "GH");
  assert.equal(otherCountry("GH"), "NG");
});

test("MISS_TEXT is the brief's fixed wording", () => {
  assert.equal(MISS_TEXT, "Not found in our copy of the register. This does not tell you whether the product is genuine. Check with NAFDAC or Ghana FDA.");
});

test("errorText: the API's message for 400, the wait for 429, plain words for the rest", () => {
  assert.equal(errorText(400, { error: { code: "validation", message: "Choose a country: NG, GH." } }), "Choose a country: NG, GH.");
  assert.equal(errorText(400, null), "The search could not be completed.");
  assert.equal(errorText(429, null, 12), "Too many searches from this address. Try again in 12 seconds.");
  assert.equal(errorText(429, null), "Too many searches from this address. Try again in a minute.");
  assert.equal(errorText(500, null), "Something went wrong on our side. Please try again.");
  assert.equal(errorText(503, { error: { message: "internal detail" } }), "Something went wrong on our side. Please try again.");
  assert.equal(errorText(0, null), "The search could not reach the server. Check your connection and try again.");
});

const waits: [number, number, { left: number; fraction: number; done: boolean }][] = [
  [10, 0, { left: 10, fraction: 1, done: false }],
  [10, 2.5, { left: 8, fraction: 0.8, done: false }],
  [10, 10, { left: 0, fraction: 0, done: true }],
  [10, 99, { left: 0, fraction: 0, done: true }],
  [0, 0, { left: 1, fraction: 1, done: false }],
];
for (const [total, elapsed, want] of waits) {
  test(`retryState(${total}, ${elapsed})`, () => assert.deepEqual(retryState(total, elapsed), want));
}

test("examples: four, each with its hint", () => {
  assert.deepEqual(EXAMPLES.map((e) => `${e.q} (${e.hint})`), ["paracetmol (typo)", "acetaminophen (common name)", "panadol (brand)", "A4-1001 (reg. number)"]);
});

test("nothing the page says, except the fixed miss wording, uses a verdict word, and there is no certificate label", () => {
  const texts = [
    ...EXAMPLES.flatMap((e) => [e.q, e.hint]),
    ...SEARCH_TIPS,
    ...["active", "expired", "withdrawn", "unknown"].map(statusLabel),
    ...CATEGORY_FILTER.map((c) => c.label),
    summaryLine(3, "GH"),
    searchLabel("NG"),
    errorText(0, null),
    errorText(429, null, 5),
    errorText(500, null),
    errorText(404, null),
  ];
  for (const t of texts) {
    assert.doesNotMatch(t, /\b(safe|genuine|authentic|fake|counterfeit)\b/i, t);
    assert.doesNotMatch(t, /certificate/i, t);
  }
});
