import assert from "node:assert/strict";
import { test } from "node:test";
import { CURL_EXAMPLE, fmt, JSON_EXAMPLE, legacyCheckUrl, PLAN_PREVIEW, PRINCIPLES, SERVICES } from "./site-view.ts";

const legacy: [Record<string, string | string[] | undefined>, string | null][] = [
  [{}, null],
  [{ utm: "x" }, null],
  [{ q: "panadol" }, "/check?q=panadol"],
  [{ country: "GH", q: "panadol" }, "/check?country=GH&q=panadol"],
  [{ country: "GH" }, "/check?country=GH"],
  [{ country: "GH", q: ["a b", "c"], category: "drug" }, "/check?country=GH&q=a+b&category=drug"],
  [{ q: "" }, null],
];
for (const [params, want] of legacy) {
  test(`legacyCheckUrl(${JSON.stringify(params)}) is ${JSON.stringify(want)}`, () => assert.equal(legacyCheckUrl(params), want));
}

test("services: three live services, each with a call to action; endpoints are GET paths or none", () => {
  assert.deepEqual(SERVICES.map((s) => s.short), ["Product check", "Public search API", "Product lookup API"]);
  assert.ok(SERVICES.every((s) => s.live && s.cta.href.startsWith("/")));
  assert.ok(SERVICES.every((s) => s.endpoint === null || s.endpoint.startsWith("GET /api/v1/")));
});

test("principles: four, in the brief's order", () => {
  assert.deepEqual(PRINCIPLES.map((p) => p.title), ["Copied as published", "One country at a time", "Always linked to the source", "No verdicts"]);
});

test("examples: curl sends a bearer key; the JSON answer parses", () => {
  assert.match(CURL_EXAMPLE, /Authorization: Bearer YOUR_API_KEY/);
  assert.equal(JSON.parse(JSON_EXAMPLE).data.result, "found");
  assert.equal(fmt(100000), "100,000");
  assert.deepEqual(PLAN_PREVIEW.map((p) => p.name), ["Free", "Pro"]);
});

test("copy: no verdict words in the site content", () => {
  const text = JSON.stringify([SERVICES, PRINCIPLES]).toLowerCase();
  for (const w of ["safe", "genuine", "authentic", "fake"]) assert.ok(!text.includes(w), w);
});
