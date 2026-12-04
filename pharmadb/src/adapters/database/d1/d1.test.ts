import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixedClock } from "../../clock/fixed/index.ts";
import { runDatabaseContract, USERS } from "../contract.test.ts";
import { createD1Double } from "./d1-double.ts";
import { errorMap } from "./errors.ts";
import { createD1Database } from "./index.ts";

runDatabaseContract("database/d1", () => {
  const clock = createFixedClock();
  return { db: createD1Database({ clock, binding: createD1Double() }), clock };
});

function setup() {
  const clock = createFixedClock();
  const binding = createD1Double();
  const db = createD1Database({ clock, binding });
  return { db, binding, clock };
}

test("database/d1: error map table", () => {
  const cases: [string, string][] = [
    ["D1_ERROR: UNIQUE constraint failed: users.email: SQLITE_CONSTRAINT", "conflict"],
    ["D1_ERROR: UNIQUE constraint failed: users.id: SQLITE_CONSTRAINT", "conflict"],
    ["D1_ERROR: NOT NULL constraint failed: users.email: SQLITE_CONSTRAINT", "validation"],
    ["D1_ERROR: Network connection lost", "network"],
    ["D1_ERROR: D1 DB is overloaded. Requests queued for too long.", "network"],
    ["D1_ERROR: no such table: users: SQLITE_ERROR", "unexpected"],
    ["something else", "unexpected"],
  ];
  for (const [message, kind] of cases) assert.equal(errorMap.map(new Error(message)), kind, message);
  assert.equal(errorMap.map("a string"), "unexpected");
  assert.equal(errorMap.map(null), "unexpected");
});

test("database/d1: real constraint failures from the double map to conflict and validation", async () => {
  const { db, binding } = setup();
  await binding.prepare("CREATE TABLE t (id TEXT PRIMARY KEY, email TEXT NOT NULL)").run();
  await binding.prepare("CREATE UNIQUE INDEX t_email ON t (email)").run();
  await binding.prepare("INSERT INTO t (id, email) VALUES (?, ?)").bind("a", "x").run();
  for (const [sql, params, kind] of [
    ["INSERT INTO t (id, email) VALUES (?, ?)", ["b", "x"], "conflict"],
    ["INSERT INTO t (id, email) VALUES (?, ?)", ["a", "y"], "conflict"],
    ["INSERT INTO t (id, email) VALUES (?, ?)", ["c", null], "validation"],
  ] as const) {
    try {
      await binding.prepare(sql).bind(...params).run();
      assert.fail("expected a throw");
    } catch (thrown) {
      assert.equal(errorMap.map(thrown), kind);
    }
  }
  assert.equal((await db.health()).ok, true);
});

test("database/d1: nothing here imports node modules or Cloudflare packages", async () => {
  const { readFileSync } = await import("node:fs");
  for (const file of ["index.ts", "errors.ts", "d1-types.ts"]) {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /from\s+["']node:/, file);
    assert.doesNotMatch(source, /from\s+["']cloudflare:/, file);
    assert.doesNotMatch(source, /\bBuffer\b/, file);
  }
});

test("database/d1: a batch with many operations uses a handful of D1 queries, not one per operation", async () => {
  const { db, binding } = setup();
  await db.migrate([USERS]);
  const ops = Array.from({ length: 60 }, (_, i) => ({
    op: "create" as const,
    collection: "users",
    record: { id: `u${String(i).padStart(3, "0")}`, email: `u${i}@x.io` },
  }));
  const before = binding.queries;
  const r = await db.batch(ops);
  assert.equal(r.ok, true);
  const used = binding.queries - before;
  // one read of the ids, one read of the unique emails, one batch
  assert.ok(used <= 3, `used ${used} queries`);
  const listed = await db.read("users").list({ limit: 200 });
  assert.equal(listed.ok && listed.value.items.length, 60);
});

test("database/d1: a batch names the failing op exactly, also when an earlier op in the same batch causes it", async () => {
  const { db } = setup();
  await db.migrate([USERS]);
  await db.write("users").create({ id: "u1", email: "ada@example.com" });
  const create = (id: string, email: string) => ({ op: "create" as const, collection: "users", record: { id, email } });

  const sameBatch = await db.batch([create("u2", "grace@example.com"), create("u3", "GRACE@example.com")]);
  assert.ok(!sameBatch.ok);
  assert.equal(!sameBatch.ok && sameBatch.error.kind, "conflict");
  assert.ok(!sameBatch.ok && sameBatch.error.message.includes("op 1 (create users u3): conflict"), !sameBatch.ok ? sameBatch.error.message : "");

  const storedClash = await db.batch([create("u4", "new@example.com"), create("u5", "ada@example.com")]);
  assert.ok(!storedClash.ok && storedClash.error.message.includes("op 1 (create users u5): conflict"));

  const afterDelete = await db.batch([{ op: "delete", collection: "users", id: "u1" }, create("u6", "ada@example.com")]);
  assert.equal(afterDelete.ok, true);

  const updateThenFree = await db.batch([
    { op: "update", collection: "users", id: "u6", patch: { email: "moved@example.com" } },
    create("u7", "ada@example.com"),
  ]);
  assert.equal(updateThenFree.ok, true);

  const missing = await db.batch([create("u8", "eight@example.com"), { op: "update", collection: "users", id: "ghost", patch: { age: 1 } }]);
  assert.ok(!missing.ok && missing.error.kind === "not_found" && missing.error.message.includes("op 1 (update users ghost): not_found"));
  const none = await db.read("users").get("u8");
  assert.equal(none.ok && none.value, null, "nothing from a failed batch is applied");

  const deleteTwice = await db.batch([
    { op: "delete", collection: "users", id: "u7" },
    { op: "delete", collection: "users", id: "u7" },
  ]);
  assert.ok(!deleteTwice.ok && deleteTwice.error.message.includes("op 1 (delete users u7): not_found"));
});

test("database/d1: an update returns the stored row, and a missing id is not_found", async () => {
  const { db, clock } = setup();
  await db.migrate([USERS]);
  await db.write("users").create({ id: "u1", email: "ada@example.com", age: 36, active: true });
  clock.advance(1000);
  const updated = await db.write("users").update("u1", { age: 37, active: false });
  assert.equal(updated.ok && updated.value.age, 37);
  assert.equal(updated.ok && updated.value.active, false);
  assert.equal(updated.ok && updated.value.email, "ada@example.com");
  const missing = await db.write("users").update("nope", { age: 1 });
  assert.equal(!missing.ok && missing.error.kind, "not_found");
});

test("database/d1: migrate on an empty database works in one batch and can be repeated", async () => {
  const { db, binding } = setup();
  const before = binding.queries;
  assert.equal((await db.migrate([USERS])).ok, true);
  assert.ok(binding.queries - before <= 4, `used ${binding.queries - before} queries`);
  assert.equal((await db.migrate([USERS])).ok, true);
  const other = createD1Database({ clock: createFixedClock(), binding });
  assert.equal((await other.write("users").create({ id: "u1", email: "a@x.io" })).ok, true, "a second adapter on the same D1 reads the stored definitions");
});
