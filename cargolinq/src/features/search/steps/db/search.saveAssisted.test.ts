import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTICE_AI_OFF, NO_FILTERS } from "../../domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { saveAssistedSearch } from "./search.saveAssisted.ts";

const found = (over: Partial<{ notice: string | null; inputTokens: number; outputTokens: number }> = {}) => ({
  items: [],
  nextCursor: null,
  total: 0,
  filters: { ...NO_FILTERS, region: "Volta" as const },
  notice: null,
  accountId: "a1",
  inputTokens: 40,
  outputTokens: 11,
  ...over,
});

for (const database of DATABASE_KINDS) {
  test(`db.search.saveAssisted (${database}): the row has the kind ai, the filters and the token counts, and the page is handed on`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveAssistedSearch.execute(found(), { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.deepEqual(Object.keys(r.value).sort(), ["filters", "items", "nextCursor", "notice", "total"]);
    }
    const rows = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(rows.ok && rows.value.length, 1);
    if (rows.ok) {
      assert.equal(rows.value[0]!.kind, "ai");
      assert.equal(rows.value[0]!.filters, '{"name":null,"cargo":null,"vehicle":null,"minKg":null,"region":"Volta"}');
      assert.deepEqual([rows.value[0]!.inputTokens, rows.value[0]!.outputTokens], [40, 11]);
    }
  });

  test(`db.search.saveAssisted (${database}): a search that never reached the model is still a row with zero tokens, and keeps its notice`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveAssistedSearch.execute(found({ notice: NOTICE_AI_OFF, inputTokens: 0, outputTokens: 0 }), { stripId: "s", ports });
    assert.equal(r.ok && r.value.notice, NOTICE_AI_OFF);
    const rows = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(rows.ok && rows.value.length, 1);
  });

  test(`db.search.saveAssisted (${database}): an empty account id is refused and nothing is saved`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveAssistedSearch.execute({ ...found(), accountId: "" }, { stripId: "s", ports });
    assert.equal(r.ok, false);
    const rows = await ports.database.read("searches").list();
    assert.equal(rows.ok && rows.value.items.length, 0);
  });
}
