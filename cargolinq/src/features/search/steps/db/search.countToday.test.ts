import assert from "node:assert/strict";
import { test } from "node:test";
import { AI_DAILY_CAP, DAY_MS } from "../../domain.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import type { Ports } from "../../../../lib/step.ts";
import { countSearchesToday } from "./search.countToday.ts";

let n = 0;
const addSearch = async (ports: Ports, accountId: string, kind: "ai" | "manual") => {
  const created = await ports.database.write("searches").create({ id: `r${++n}`, accountId, kind, filters: "{}", inputTokens: 0, outputTokens: 0 });
  assert.equal(created.ok, true);
};

for (const database of DATABASE_KINDS) {
  test(`db.search.countToday (${database}): a new account is not capped, and the text is passed on`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await countSearchesToday.execute({ accountId: "a1", text: "tyres to Kumasi" }, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { accountId: "a1", text: "tyres to Kumasi", capped: false } });
  });

  test(`db.search.countToday (${database}): 19 AI searches are fine and the 20th reaches the cap`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    for (let i = 0; i < AI_DAILY_CAP - 1; i++) await addSearch(ports, "a1", "ai");
    const before = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(before.ok && before.value.capped, false);
    await addSearch(ports, "a1", "ai");
    const after = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(after.ok && after.value.capped, true);
  });

  test(`db.search.countToday (${database}): manual searches and other accounts do not count`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    for (let i = 0; i < 30; i++) await addSearch(ports, "a1", "manual");
    for (let i = 0; i < 30; i++) await addSearch(ports, "other", "ai");
    const r = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(r.ok && r.value.capped, false);
  });

  test(`db.search.countToday (${database}): searches older than 24 hours do not count, and the window moves with the clock`, async (t) => {
    const { ports, clock, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    for (let i = 0; i < AI_DAILY_CAP; i++) await addSearch(ports, "a1", "ai");
    const now = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(now.ok && now.value.capped, true);
    clock.advance(DAY_MS - 1000);
    const almost = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(almost.ok && almost.value.capped, true);
    clock.advance(2000);
    const later = await countSearchesToday.execute({ accountId: "a1", text: "x" }, { stripId: "s", ports });
    assert.equal(later.ok && later.value.capped, false);
  });

  test(`db.search.countToday (${database}): an empty account id is refused, and the typed text is not logged`, async (t) => {
    const { ports, logger, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const refused = await countSearchesToday.execute({ accountId: "", text: "x" }, { stripId: "s", ports });
    assert.equal(refused.ok, false);
    await countSearchesToday.execute({ accountId: "a1", text: "secret cargo words" }, { stripId: "s", ports });
    assert.equal(JSON.stringify(logger.entries).includes("secret cargo words"), false);
  });
}
