import assert from "node:assert/strict";
import { test } from "node:test";
import { runStrip } from "../../../lib/strip.ts";
import { DATABASE_KINDS, makeTestPorts } from "../testing.ts";
import type { DatabaseKind } from "../testing.ts";
import { offer } from "./billing.offer.strip.ts";

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`billing.offer [db ${database}]: ${name}`, () => body(database));
}

const breakDatabase = <P extends { database: object }>(ports: P): P => ({
  ...ports,
  database: {
    ...ports.database,
    read: (): never => {
      throw new Error("connection string: postgres://secret");
    },
  },
});

matrix("a visitor sees every plan, cheapest first, with prices in GHS", async (database) => {
  const env = await makeTestPorts({ database });
  try {
    const r = await runStrip(offer, env.ports, {});
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.deepEqual(r.value.plans.map((p) => p.name), ["Free", "Pro"]);
    assert.ok(r.value.plans.every((p) => p.currency === "GHS"));
  } finally {
    env.cleanup();
  }
});

matrix("no plans on offer is a success with an empty list", async (database) => {
  const env = await makeTestPorts({ database });
  try {
    await env.ports.database.write("plans").delete("free");
    await env.ports.database.write("plans").delete("pro");
    const r = await runStrip(offer, env.ports, {});
    assert.deepEqual(r.ok && r.value, { plans: [] });
  } finally {
    env.cleanup();
  }
});

matrix("a database failure gives a generic message and never leaks its text", async (database) => {
  const env = await makeTestPorts({ database });
  try {
    const r = await runStrip(offer, breakDatabase(env.ports), {});
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.display.type, "generic");
      assert.equal(JSON.stringify(r.display).includes("secret"), false);
    }
  } finally {
    env.cleanup();
  }
});
