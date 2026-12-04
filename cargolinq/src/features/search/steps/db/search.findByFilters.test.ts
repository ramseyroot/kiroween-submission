import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_FILTERS } from "../../domain.ts";
import { addSampleDirectory } from "../../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { findByFilters } from "./search.findByFilters.ts";

const query = (over: Partial<{ accountId: string | null; cursor: string | null; limit: number | null; filters: typeof NO_FILTERS }> = {}) => ({
  accountId: null,
  filters: NO_FILTERS,
  cursor: null,
  limit: null,
  ...over,
});

for (const database of DATABASE_KINDS) {
  test(`db.search.findByFilters (${database}): no filters list everyone but suspended, and the account and filters are passed on`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    const r = await findByFilters.execute(query({ accountId: "a1" }), { stripId: "s", ports });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.deepEqual(r.value.items.map((c) => c.name), ["Medi Route", "Tyre Movers", "Cape Coast Carriers", "Green Pending"]);
    assert.equal(r.value.total, 4);
    assert.equal(r.value.accountId, "a1");
    assert.deepEqual(r.value.filters, NO_FILTERS);
    assert.equal(r.value.notice, null);
  });

  test(`db.search.findByFilters (${database}): filters narrow the list, and a company not on the platform stays in, tagged unknown`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    const r = await findByFilters.execute(query({ filters: { ...NO_FILTERS, cargo: "tyres", minKg: 20000 } }), { stripId: "s", ports });
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.deepEqual(r.value.items.map((c) => [c.name, c.details]), [["Tyre Movers", "known"], ["Cape Coast Carriers", "unknown"]]);
  });

  test(`db.search.findByFilters (${database}): a bad cursor or page size is a user error`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await addSampleDirectory(ports);
    for (const bad of [{ cursor: "abc" }, { cursor: "99" }, { limit: 0 }, { limit: 51 }]) {
      const r = await findByFilters.execute(query(bad), { stripId: "s", ports });
      assert.equal(r.ok, false, JSON.stringify(bad));
      if (!r.ok) {
        assert.equal(r.error.kind, "validation");
        assert.equal(r.error.audience, "user");
        assert.equal(r.error.userMessage, "That page link is not valid.");
      }
    }
  });

  test(`db.search.findByFilters (${database}): an empty directory is an empty page`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await findByFilters.execute(query(), { stripId: "s", ports });
    assert.equal(r.ok && r.value.total, 0);
    assert.deepEqual(r.ok && r.value.items, []);
  });
}
