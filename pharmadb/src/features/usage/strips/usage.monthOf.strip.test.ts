import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import type { Principal } from "../../../lib/principal.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import { monthOf } from "./usage.monthOf.strip.ts";
import { record } from "./usage.record.strip.ts";

const accountOf = (p: Principal): string => (p.kind === "anonymous" ? "" : p.accountId);

for (const database of DATABASE_KINDS) {
  test(`usage.monthOf [db ${database}]: a chosen month shows that month's rows only`, async () => {
    const env = await makeTestPorts({ database });
    try {
      const a = accountOf(env.principals.ada);
      for (const outcome of ["ok", "ok", "client_error"] as const) {
        assert.equal((await runStrip(record, env.ports, { accountId: a, subject: "key1", endpoint: "products.lookup", outcome })).ok, true);
      }
      const now = await runStrip(monthOf, env.ports, { principal: env.principals.ada, month: "2026-11" });
      assert.deepEqual(now.ok && now.value, {
        month: "2026-11",
        total: 3,
        byEndpoint: [{ endpoint: "products.lookup", ok: 2, clientError: 1, serverError: 0, total: 3 }],
      });
      const before = await runStrip(monthOf, env.ports, { principal: env.principals.ada, month: "2026-10" });
      assert.deepEqual(before.ok && before.value, { month: "2026-10", total: 0, byEndpoint: [] });
      const other = await runStrip(monthOf, env.ports, { principal: env.principals.grace, month: "2026-11" });
      assert.equal(other.ok && other.value.total, 0);
    } finally {
      env.cleanup();
    }
  });

  test(`usage.monthOf [db ${database}]: a bad month and a guest each get a toast`, async () => {
    const env = await makeTestPorts({ database });
    try {
      const bad = await runStrip(monthOf, env.ports, { principal: env.principals.ada, month: "2026-13" });
      assert.equal(bad.ok, false);
      if (!bad.ok) assert.deepEqual(bad.display, { type: "toast", message: "Choose a month like 2026-12." });
      const guest = await runStrip(monthOf, env.ports, { principal: { kind: "anonymous", ip: "page" }, month: "2026-11" });
      assert.equal(guest.ok, false);
      if (!guest.ok) assert.equal(guest.display.type, "toast");
    } finally {
      env.cleanup();
    }
  });
}
