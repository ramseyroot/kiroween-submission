import assert from "node:assert/strict";
import { test } from "node:test";
import { DATABASE_KINDS, makeTestPorts } from "../../testing.ts";
import { listPlans } from "./billing.listPlans.ts";

for (const database of DATABASE_KINDS) {
  test(`db.billing.listPlans (${database}): lists the seeded plans, cheapest first, in GHS`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    const r = await listPlans.execute({}, { stripId: "s", ports });
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.deepEqual(r.value.plans.map((p) => [p.id, p.priceMinor, p.currency]), [["free", 0, "GHS"], ["pro", 9_900, "GHS"]]);
  });

  test(`db.billing.listPlans (${database}): a plan added later sorts by price`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await ports.database.write("plans").create({ id: "mid", name: "Standard", priceMinor: 4_900, currency: "GHS", perMinute: 120, perMonth: 10_000, features: '["basic"]' });
    const r = await listPlans.execute({}, { stripId: "s", ports });
    assert.deepEqual(r.ok && r.value.plans.map((p) => p.id), ["free", "mid", "pro"]);
  });

  test(`db.billing.listPlans (${database}): no plans is an empty list, not an error`, async (t) => {
    const { ports, cleanup } = await makeTestPorts({ database });
    t.after(cleanup);
    await ports.database.write("plans").delete("free");
    await ports.database.write("plans").delete("pro");
    const r = await listPlans.execute({}, { stripId: "s", ports });
    assert.deepEqual(r, { ok: true, value: { plans: [] } });
  });
}
