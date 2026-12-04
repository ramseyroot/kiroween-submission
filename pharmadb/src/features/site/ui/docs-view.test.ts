import { test } from "node:test";
import assert from "node:assert/strict";
import { ANONYMOUS_PER_MINUTE, DOC_SECTIONS, docsMetadata, inlineParts } from "./docs-view.ts";
import type { DocBlock } from "./docs-view.ts";
import { PLAN_PREVIEW, fmt } from "./site-view.ts";

const textOf = (b: DocBlock): string[] =>
  b.kind === "p" ? [b.text] : b.kind === "code" ? [b.label, b.code] : b.kind === "list" ? [...b.items] : [b.caption, ...b.head, ...b.rows.flat()];
const all = DOC_SECTIONS.flatMap((s) => [s.title, ...s.blocks.flatMap(textOf)]).join("\n");

test("sections cover what requirement 15.1 lists, with unique anchors", () => {
  const ids = DOC_SECTIONS.map((s) => s.id);
  assert.deepEqual(ids, ["start", "auth", "search", "lookup", "fields", "errors", "limits", "sources"]);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of DOC_SECTIONS) assert.ok(s.blocks.length > 0, s.id);
});

test("the facts the API holds", () => {
  for (const needle of ["Authorization: Bearer", "X-API-Key", "/api/v1/public/search", "/api/v1/products/{country}/{regNo}", "not_found", "Retry-After", "request_id", "429", '"data"']) {
    assert.ok(all.includes(needle), needle);
  }
});

test("the limits table uses the plan and anonymous limits", () => {
  const limits = DOC_SECTIONS.find((s) => s.id === "limits")!.blocks.find((b) => b.kind === "table");
  assert.ok(limits && limits.kind === "table");
  assert.deepEqual(limits.rows[0], ["No key (per address)", fmt(ANONYMOUS_PER_MINUTE), "Not counted"]);
  for (const [i, p] of PLAN_PREVIEW.entries()) assert.deepEqual(limits.rows[i + 1], [`${p.name} plan`, fmt(p.perMinute), fmt(p.perMonth)]);
});

test("inlineParts splits on backticks", () => {
  const rows: [string, { code: boolean; text: string }[]][] = [
    ["plain", [{ code: false, text: "plain" }]],
    ["send `q` now", [{ code: false, text: "send " }, { code: true, text: "q" }, { code: false, text: " now" }]],
    ["`a``b`", [{ code: true, text: "a" }, { code: true, text: "b" }]],
    ["", []],
  ];
  for (const [input, want] of rows) assert.deepEqual(inlineParts(input), want, input);
});

test("no banned words and no certificate wording", () => {
  const lower = (all + docsMetadata.description).toLowerCase();
  for (const w of ["safe", "genuine", "authentic", "fake", "certificate"]) assert.equal(lower.includes(w), false, w);
});
