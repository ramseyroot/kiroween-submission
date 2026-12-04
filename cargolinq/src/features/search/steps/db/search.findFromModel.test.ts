import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTICE_AI_OFF, NO_FILTERS } from "../../domain.ts";
import { addSampleDirectory } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { findFromModel } from "./search.findFromModel.ts";

const input = (over: Partial<{ filters: typeof NO_FILTERS; notice: string | null }> = {}) => ({
  accountId: "a1",
  filters: NO_FILTERS,
  notice: null,
  inputTokens: 30,
  outputTokens: 9,
  ...over,
});

for (const database of DATABASE_KINDS) {
  test(`db.search.findFromModel (${database}): the model's filters narrow the list, and the tokens and notice are passed on`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    const r = await findFromModel.execute(input({ filters: { ...NO_FILTERS, cargo: "drugs", region: "Central" } }), { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.deepEqual(r.value.items.map((c) => c.name), ["Medi Route", "Cape Coast Carriers"]);
    assert.deepEqual([r.value.accountId, r.value.inputTokens, r.value.outputTokens, r.value.notice], ["a1", 30, 9, null]);
    assert.deepEqual(r.value.filters, { ...NO_FILTERS, cargo: "drugs", region: "Central" });
  });

  test(`db.search.findFromModel (${database}): empty filters from a failed model give the full list and keep the notice`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    const r = await findFromModel.execute(input({ notice: NOTICE_AI_OFF }), { stripId: "s", ports });
    assert.equal(r.ok && r.value.total, 4);
    assert.equal(r.ok && r.value.notice, NOTICE_AI_OFF);
  });

  test(`db.search.findFromModel (${database}): it returns the first page only`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    for (let i = 0; i < 25; i++) {
      const created = await ports.database.write("companies").create({ id: `x${i}`, name: `Extra ${String(i).padStart(2, "0")}`, nameKey: `Extra ${i}`, status: "verified", phones: ",1,", city: "Accra", region: "Greater Accra" });
      assert.equal(created.ok, true);
    }
    const r = await findFromModel.execute(input(), { stripId: "s", ports });
    assert.equal(r.ok && r.value.items.length, 20);
    assert.equal(r.ok && r.value.nextCursor, "20");
  });
}
