import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TEXT, endpointLabel, fmt, isCurrentMonth, monthLabel, monthOptions, monthParam, NOT_FOUND_NOTE, percentUsed, requestsLeft, resetDate, totalRow } from "./usage-view.ts";

const now = new Date("2026-12-04T09:00:00.000Z");

test("monthParam: the address, else the current month", () => {
  const rows: [Record<string, string | string[] | undefined>, string][] = [
    [{}, "2026-12"],
    [{ month: "" }, "2026-12"],
    [{ month: " 2026-03 " }, "2026-03"],
    [{ month: ["2025-11", "x"] }, "2025-11"],
    [{ month: "nope" }, "nope"],
  ];
  for (const [params, want] of rows) assert.equal(monthParam(params, now), want);
});

test("monthLabel and resetDate", () => {
  const rows: [string, string, string | null][] = [
    ["2026-12", "December 2026", "1 Jan 2027"],
    ["2026-01", "January 2026", "1 Feb 2026"],
    ["2026-13", "2026-13", null],
  ];
  for (const [m, label, reset] of rows) {
    assert.equal(monthLabel(m), label);
    assert.equal(resetDate(m), reset);
  }
});

test("monthOptions: the last 12 months, newest first, across the year", () => {
  const o = monthOptions(now);
  assert.equal(o.length, 12);
  assert.deepEqual(o[0], { value: "2026-12", label: "December 2026" });
  assert.equal(o[11]!.value, "2026-01");
  assert.equal(monthOptions(new Date("2026-02-28T00:00:00Z"), 3).map((x) => x.value).join(), "2026-02,2026-01,2025-12");
});

test("percentUsed and requestsLeft", () => {
  const rows: [number, number | null, number | null, number | null][] = [
    [141, 1000, 14.1, 859],
    [0, 1000, 0, 1000],
    [1000, 1000, 100, 0],
    [1500, 1000, 100, 0],
    [1, 3, 33.3, 2],
    [10, null, null, null],
    [10, 0, null, null],
    [10, Number.MAX_SAFE_INTEGER, 0, Number.MAX_SAFE_INTEGER - 10],
  ];
  for (const [total, limit, pct, left] of rows) {
    assert.equal(percentUsed(total, limit), pct, `${total}/${limit}`);
    assert.equal(requestsLeft(total, limit), left);
  }
});

test("isCurrentMonth", () => {
  assert.equal(isCurrentMonth("2026-12", now), true);
  assert.equal(isCurrentMonth("2026-11", now), false);
});

test("totalRow adds each column", () => {
  assert.deepEqual(totalRow([]), { ok: 0, clientError: 0, serverError: 0, total: 0 });
  assert.deepEqual(
    totalRow([
      { endpoint: "a", ok: 120, clientError: 6, serverError: 0, total: 126 },
      { endpoint: "b", ok: 14, clientError: 1, serverError: 2, total: 17 },
    ]),
    { ok: 134, clientError: 7, serverError: 2, total: 143 },
  );
});

test("endpointLabel names known endpoints and keeps unknown ones", () => {
  assert.deepEqual(endpointLabel("products.lookup"), { label: "Product lookup", path: "GET /api/v1/products/{country}/{regNo}" });
  assert.deepEqual(endpointLabel("x.y"), { label: "x.y", path: null });
  assert.equal(fmt(100000), "100,000");
});

test("no banned words in the page's texts", () => {
  const all = [NOT_FOUND_NOTE, EMPTY_TEXT].join(" ").toLowerCase();
  for (const w of ["safe", "genuine", "authentic", "fake"]) assert.equal(all.includes(w), false, w);
});
