import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { addSampleDirectory } from "../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { runSearch } from "./search.run.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`${name} [db ${database}]`, () => body(database));
}

const names = (r: { ok: true; value: { items: { name: string }[] } }) => r.value.items.map((c) => c.name);
const query = (over: Partial<{ accountId: string | null; name: string | null }> = {}) => ({
  accountId: null, name: null, cargo: null, vehicle: null, minKg: null, region: null, cursor: null, limit: null, ...over,
});

matrix("search.run: a name filter narrows the page and is saved with the search", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addSampleDirectory(ports);
    const r = await runStrip(runSearch, ports, query({ accountId: "a1", name: "  TYRE " }));
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.deepEqual(names(r), ["Tyre Movers"]);
    assert.equal(r.value.filters.name, "TYRE");
    const rows = await ports.database.read("searches").findBy("accountId", "a1");
    assert.equal(rows.ok && String(rows.value[0]?.filters).includes('"name":"TYRE"'), true);
  } finally {
    cleanup();
  }
});

matrix("search.run: a name of 101 characters is a toast that does not repeat the text, and nothing is saved", async (database) => {
  const { ports, cleanup } = await makeTestPorts({ database });
  try {
    await addSampleDirectory(ports);
    const typed = "n".repeat(101);
    const r = await runStrip(runSearch, ports, query({ accountId: "a1", name: typed }));
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.display.type, "toast");
      assert.equal(JSON.stringify(r).includes(typed), false);
    }
    const rows = await ports.database.read("searches").list();
    assert.equal(rows.ok && rows.value.items.length, 0);
  } finally {
    cleanup();
  }
});
