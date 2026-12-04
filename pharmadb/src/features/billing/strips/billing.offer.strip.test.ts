import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import { offer } from "./billing.offer.strip.ts";

for (const database of DATABASE_KINDS) {
  test(`billing.offer [db ${database}]: anyone sees the plans, cheapest first, with their limits`, async () => {
    const env = await makeTestPorts({ database });
    try {
      const r = await runStrip(offer, env.ports, {});
      assert.equal(r.ok, true);
      if (!r.ok) return;
      assert.deepEqual(
        r.value.plans.map((p) => [p.id, p.perMinute, p.perMonth]),
        [
          ["free", 60, 1_000],
          ["pro", 600, 100_000],
        ],
      );
    } finally {
      env.cleanup();
    }
  });

  test(`billing.offer [db ${database}]: no plans is an empty list, not an error`, async () => {
    const env = await makeTestPorts({ database });
    try {
      for (const id of ["free", "pro"]) await env.ports.database.write("plans").delete(id);
      const r = await runStrip(offer, env.ports, {});
      assert.deepEqual(r.ok && r.value.plans, []);
    } finally {
      env.cleanup();
    }
  });
}
