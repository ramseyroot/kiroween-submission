// The site's pages show some numbers and wording as fixed text. This test fails when that text drifts from the data
// it describes: the stored plans, the anonymous rate limit, the products feature's lookup wording and search limits.

import assert from "node:assert/strict";
import { test } from "node:test";
import { ANONYMOUS_RULE } from "../../src/lib/http.ts";
import { SEED_PLANS } from "../../src/features/billing/domain.ts";
import { FOUND_MESSAGE, MAX_QUERY_LENGTH, MAX_RESULTS, NOT_FOUND_MESSAGE } from "../../src/features/products/domain.ts";
import { MISS_TEXT } from "../../src/features/products/ui/check-view.ts";
import { LOOKUP_EXAMPLE, PLAN_PREVIEW, SERVICES, fmt } from "../../src/features/site/ui/site-view.ts";
import { ANONYMOUS_PER_MINUTE, DOC_SECTIONS } from "../../src/features/site/ui/docs-view.ts";

const plan = (id: string) => {
  const p = SEED_PLANS.find((x) => x.id === id);
  if (!p) throw new Error(`no seed plan ${id}`);
  return p;
};

test("the Landing pricing preview matches the stored Free and Pro plans", () => {
  assert.deepEqual(
    PLAN_PREVIEW.map((p) => [p.name, p.perMinute, p.perMonth]),
    ["free", "pro"].map((id) => [plan(id).name, plan(id).perMinute, plan(id).perMonth]),
  );
});

test("the keyless services show the anonymous limit; the lookup shows the Free to Pro range", () => {
  const anonymousPerMinute = Math.round(ANONYMOUS_RULE.limit * (60_000 / ANONYMOUS_RULE.windowMs));
  for (const id of ["check", "search"]) {
    const s = SERVICES.find((x) => x.id === id)!;
    assert.deepEqual(s.perMinute, [anonymousPerMinute, anonymousPerMinute], id);
    assert.equal(s.limit, `${anonymousPerMinute}/min per address`, id);
  }
  const lookup = SERVICES.find((x) => x.id === "lookup")!;
  assert.deepEqual(lookup.perMinute, [plan("free").perMinute, plan("pro").perMinute]);
  assert.equal(lookup.limit, `${plan("free").perMinute} to ${plan("pro").perMinute}/min`);
});

test("the lookup example and the miss wording are the API's own words", () => {
  assert.equal(LOOKUP_EXAMPLE.message, FOUND_MESSAGE);
  assert.equal(MISS_TEXT, NOT_FOUND_MESSAGE);
});

test("the Docs limits table matches the stored plans and the anonymous rule", () => {
  const anonymousPerMinute = Math.round(ANONYMOUS_RULE.limit * (60_000 / ANONYMOUS_RULE.windowMs));
  assert.equal(ANONYMOUS_PER_MINUTE, anonymousPerMinute);
  const table = DOC_SECTIONS.find((s) => s.id === "limits")!.blocks.find((b) => b.kind === "table");
  assert.ok(table && table.kind === "table");
  assert.deepEqual(table.rows, [
    ["No key (per address)", fmt(anonymousPerMinute), "Not counted"],
    ...["free", "pro"].map((id) => [`${plan(id).name} plan`, fmt(plan(id).perMinute), fmt(plan(id).perMonth)]),
  ]);
});

test("the Docs search limits and lookup wording are the API's own", () => {
  const search = JSON.stringify(DOC_SECTIONS.find((s) => s.id === "search"));
  assert.ok(search.includes(`1 to ${MAX_QUERY_LENGTH} characters`));
  assert.ok(search.includes(`Up to ${MAX_RESULTS} results`));
  const lookup = JSON.stringify(DOC_SECTIONS.find((s) => s.id === "lookup"));
  assert.ok(lookup.includes(JSON.stringify(FOUND_MESSAGE).slice(1, -1)));
});
