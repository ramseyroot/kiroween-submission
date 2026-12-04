import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTICE_AI_OFF, NOTICE_CAP, NO_FILTERS } from "./domain.ts";
import { noticeCode, noticeText, readQuery, searchUrl } from "./form.ts";

test("search/form: the address is read as text, empty and repeated values are handled, and nothing is checked", () => {
  assert.deepEqual(readQuery({ cargo: "tyres", vehicle: "", minKg: " 5000 ", region: ["Ashanti", "Volta"], cursor: undefined, ai: "1", notice: "cap" }), {
    name: null,
    cargo: "tyres",
    vehicle: null,
    minKg: "5000",
    region: "Ashanti",
    cursor: null,
    ai: true,
    notice: "cap",
  });
  assert.deepEqual(readQuery({}), { name: null, cargo: null, vehicle: null, minKg: null, region: null, cursor: null, ai: false, notice: null });
  assert.equal(readQuery({ cargo: "weapons" }).cargo, "weapons");
});

test("search/form: an unknown notice code or an ai flag other than 1 is ignored", () => {
  const q = readQuery({ ai: "yes", notice: "<script>" });
  assert.equal(q.ai, false);
  assert.equal(q.notice, null);
});

test("search/form: the address of a search has only the filters that are set", () => {
  assert.equal(searchUrl(NO_FILTERS), "/search");
  assert.equal(searchUrl({ name: null, cargo: "tyres", vehicle: null, minKg: 5000, region: "Greater Accra" }), "/search?cargo=tyres&minKg=5000&region=Greater+Accra");
  assert.equal(searchUrl({ ...NO_FILTERS, region: "Ashanti" }, { cursor: "20", ai: true, notice: "off" }), "/search?region=Ashanti&cursor=20&ai=1&notice=off");
});

test("search/form: an address built here reads back to the same filters", () => {
  const url = searchUrl({ name: null, cargo: "food", vehicle: "van", minKg: 900, region: "Bono East" }, { ai: true });
  const params = Object.fromEntries(new URL(url, "http://x").searchParams);
  assert.deepEqual(readQuery(params), { name: null, cargo: "food", vehicle: "van", minKg: "900", region: "Bono East", cursor: null, ai: true, notice: null });
});

test("search/form: notices map to short codes and back", () => {
  assert.equal(noticeCode(NOTICE_CAP), "cap");
  assert.equal(noticeCode(NOTICE_AI_OFF), "off");
  assert.equal(noticeCode(null), null);
  assert.equal(noticeCode("something else"), null);
  assert.equal(noticeText("cap"), NOTICE_CAP);
  assert.equal(noticeText("off"), NOTICE_AI_OFF);
  assert.equal(noticeText(null), null);
});

test("search/form: the name is read trimmed, written first, and left out when empty", () => {
  assert.equal(readQuery({ name: "  Tyre  " }).name, "Tyre");
  assert.equal(readQuery({ name: "   " }).name, null);
  assert.equal(searchUrl({ ...NO_FILTERS, name: "Tyre Movers", region: "Ashanti" }), "/search?name=Tyre+Movers&region=Ashanti");
  assert.equal(searchUrl({ ...NO_FILTERS, name: null }), "/search");
  const params = Object.fromEntries(new URL(searchUrl({ ...NO_FILTERS, name: "Tyre Movers" }), "http://x").searchParams);
  assert.equal(readQuery(params).name, "Tyre Movers");
});
