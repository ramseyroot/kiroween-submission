import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTICE_AI_OFF, NOTICE_CAP, NO_FILTERS } from "../../domain.ts";
import { makeTestPorts } from "../../testing.ts";
import { parseModelFilters } from "./search.parseModelFilters.ts";

const tokens = { inputTokens: 30, outputTokens: 9 };
const run = async (text: string | null, notice: string | null = null) => {
  const { ports } = await makeTestPorts();
  return parseModelFilters.execute({ accountId: "a1", text, notice, ...tokens }, { stripId: "s", ports });
};

test("pure.search.parseModelFilters: a good answer gives filters, no notice, and passes the tokens on", async () => {
  const r = await run('{"cargo":"tyres","vehicle":null,"minKg":null,"region":"Ashanti"}');
  assert.deepEqual(r, { ok: true, value: { accountId: "a1", filters: { ...NO_FILTERS, cargo: "tyres", region: "Ashanti" }, notice: null, ...tokens } });
});

test("pure.search.parseModelFilters: values outside the lists are dropped, and the notice stays empty", async () => {
  const r = await run('{"cargo":"weapons","vehicle":"truck","region":"Atlantis"}');
  assert.deepEqual(r.ok && r.value.filters, { ...NO_FILTERS, vehicle: "truck" });
  assert.equal(r.ok && r.value.notice, null);
});

test("pure.search.parseModelFilters: an answer with no JSON gives empty filters and the AI-off notice", async () => {
  const r = await run("I am sorry, I cannot do that.");
  assert.equal(r.ok && r.value.notice, NOTICE_AI_OFF);
  assert.deepEqual(r.ok && r.value.filters, NO_FILTERS);
});

test("pure.search.parseModelFilters: no answer keeps the notice that came before it", async () => {
  const off = await run(null, NOTICE_AI_OFF);
  assert.deepEqual(off.ok && [off.value.filters, off.value.notice], [NO_FILTERS, NOTICE_AI_OFF]);
  const capped = await run(null, NOTICE_CAP);
  assert.equal(capped.ok && capped.value.notice, NOTICE_CAP);
});

test("pure.search.parseModelFilters: company names in the answer are not carried", async () => {
  const r = await run('{"cargo":"food","companies":["Evil Ltd"]}');
  assert.equal(JSON.stringify(r).includes("Evil"), false);
});

test("pure.search.parseModelFilters: a name in the answer is dropped", async () => {
  const r = await run('{"name":"Tyre Movers","cargo":"tyres","vehicle":null,"minKg":null,"region":null}');
  assert.equal(r.ok && r.value.filters.name, null);
  assert.equal(r.ok && r.value.filters.cargo, "tyres");
});
