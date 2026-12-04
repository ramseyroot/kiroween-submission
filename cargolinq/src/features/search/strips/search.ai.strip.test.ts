import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { addSampleDirectory } from "../test-data.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { aiSearch } from "./search.ai.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`${name} [db ${database}]`, () => body(database));
}

const names = (r: { ok: true; value: { items: { name: string }[] } }) => r.value.items.map((c) => c.name);

matrix("search.ai: the search saves no name, even when the model returns one", async (database) => {
  const answer = '{"name":"Tyre Movers","cargo":"tyres","vehicle":null,"minKg":null,"region":"Ashanti"}';
  const { ports, cleanup } = await makeTestPorts({ database, llmRules: [{ match: "tyres", reply: answer }] });
  try {
    await addSampleDirectory(ports);
    const r = await runStrip(aiSearch, ports, { accountId: "a1", text: "tyres please" });
    assert.equal(r.ok, true, JSON.stringify(r));
    if (!r.ok) return;
    assert.equal(r.value.filters.name, null);
    assert.deepEqual(names(r), ["Tyre Movers", "Cape Coast Carriers"]);
  } finally {
    cleanup();
  }
});
