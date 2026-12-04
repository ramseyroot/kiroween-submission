import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_FILTERS } from "../../domain.ts";
import type { SearchResult } from "../../domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { saveManualSearch } from "./search.saveManual.ts";

const found = (accountId: string | null): SearchResult & { accountId: string | null } => ({
  items: [{ id: "c1", name: "Tyre Movers", city: "Kumasi", region: "Ashanti", tag: "Verified", cargoTypes: ["tyres"], vehicleTypes: ["truck"], details: "known" }],
  nextCursor: null,
  total: 1,
  filters: { ...NO_FILTERS, cargo: "tyres" },
  notice: null,
  accountId,
});

for (const database of DATABASE_KINDS) {
  test(`db.search.saveManual (${database}): a signed-in search is saved with its filters and no tokens, and the page is handed on without the account`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveManualSearch.execute(found("a1"), { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (r.ok) {
      assert.equal(r.value.total, 1);
      assert.equal("accountId" in r.value, false);
    }
    const rows = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(rows.ok && rows.value.length, 1);
    if (rows.ok) {
      assert.equal(rows.value[0]!.kind, "manual");
      assert.equal(rows.value[0]!.filters, '{"name":null,"cargo":"tyres","vehicle":null,"minKg":null,"region":null}');
      assert.deepEqual([rows.value[0]!.inputTokens, rows.value[0]!.outputTokens], [0, 0]);
    }
  });

  test(`db.search.saveManual (${database}): a visitor saves nothing, and still gets the page`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await saveManualSearch.execute(found(null), { stripId: "s", ports });
    assert.equal(r.ok && r.value.items.length, 1);
    const rows = await ports.database.read("searches").list();
    assert.equal(rows.ok && rows.value.items.length, 0);
  });

  test(`db.search.saveManual (${database}): two searches make two rows, and each account sees only its own`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await saveManualSearch.execute(found("a1"), { stripId: "s", ports });
    await saveManualSearch.execute(found("a1"), { stripId: "s", ports });
    await saveManualSearch.execute(found("a2"), { stripId: "s", ports });
    const a1 = await ports.database.read("searches").findBy("accountId", "a1");
    const a2 = await ports.database.read("searches").findBy("accountId", "a2");
    assert.deepEqual([a1.ok && a1.value.length, a2.ok && a2.value.length], [2, 1]);
  });
}
