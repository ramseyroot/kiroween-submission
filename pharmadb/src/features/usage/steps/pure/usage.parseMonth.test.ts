import assert from "node:assert/strict";
import { test } from "node:test";
import type { Principal } from "../../../../lib/principal.ts";
import { makeTestPorts } from "../../testing.ts";
import { parseMonth } from "./usage.parseMonth.ts";

const principal: Principal = { kind: "user", accountId: "a1", role: "user" };

const cases: [string, string | null][] = [
  ["2026-12", "2026-12"],
  ["2026-01", "2026-01"],
  [" 2026-11 ", "2026-11"],
  ["2026-13", null],
  ["2026-00", null],
  ["2026-1", null],
  ["26-12", null],
  ["1999-12", null],
  ["", null],
  ["2026/12", null],
  ["2026-12-01", null],
];

for (const [month, want] of cases) {
  test(`pure.usage.parseMonth: ${JSON.stringify(month)} -> ${want ?? "rejected"}`, async () => {
    const { ports, cleanup } = await makeTestPorts();
    try {
      const r = await parseMonth.execute({ principal, month }, { stripId: "s", ports });
      if (want === null) {
        assert.equal(r.ok, false);
        if (!r.ok) {
          assert.equal(r.error.kind, "validation");
          assert.equal(r.error.userMessage, "Choose a month like 2026-12.");
        }
      } else {
        assert.deepEqual(r, { ok: true, value: { principal, month: want } });
      }
    } finally {
      cleanup();
    }
  });
}
