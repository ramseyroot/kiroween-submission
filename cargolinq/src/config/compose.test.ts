import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { createD1Double } from "../adapters/database/d1/d1-double.ts";
import { compose, composeOrThrow } from "./compose.ts";
import { profiles } from "./profiles.ts";
import { registry } from "./registry.ts";

const tmp = mkdtempSync(join(tmpdir(), "skel-compose-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

const testLocal = {
  ...profiles.local,
  adapters: { ...profiles.local.adapters, logger: "memory" },
  paths: { database: join(tmp, "local.db"), storage: join(tmp, "local-files") },
};
const set = { local: testLocal, dev: profiles.dev, prod: profiles.prod };

const problemsOf = (r: ReturnType<typeof compose>): string[] => (r.ok ? [] : r.problems);

test("a missing or unknown APP_ENV stops startup with a readable message", () => {
  assert.match(problemsOf(compose({ env: {}, profiles: set })).join(), /APP_ENV is not set/);
  assert.match(problemsOf(compose({ env: { APP_ENV: "" }, profiles: set })).join(), /APP_ENV is not set/);
  const unknown = problemsOf(compose({ env: { APP_ENV: "staging" }, profiles: set }));
  assert.match(unknown.join(), /"staging", which is not a profile.*local, dev, prod/);
  assert.match(problemsOf(compose({ env: { APP_ENV: "__proto__" }, profiles: set })).join(), /not a profile/);
});

test("a profile that fails the schema lists every problem", () => {
  const broken = { ...testLocal, env: "nowhere", adapters: { ...testLocal.adapters, cache: "kv", database: "mongo" }, allowedHosts: "x" };
  const problems = problemsOf(compose({ env: { APP_ENV: "local" }, profiles: { ...set, local: broken } }));
  assert.equal(problems.length >= 4, true, problems.join("\n"));
  assert.equal(problems.some((p) => /adapters\.cache/.test(p)), true);
  assert.equal(problems.some((p) => /adapters\.database/.test(p)), true);
});

test("local with a non-local host does not start", () => {
  const local = { ...testLocal, allowedHosts: ["localhost", "db.example.com"] };
  const problems = problemsOf(compose({ env: { APP_ENV: "local" }, profiles: { ...set, local } }));
  assert.match(problems.join(), /local may only allow local hosts.*db\.example\.com/);
});

test("dev with a production host does not start", () => {
  const prod = { ...profiles.prod, allowedHosts: ["api.shop.com"] };
  const dev = { ...profiles.dev, allowedHosts: ["api.shop.com"] };
  const problems = problemsOf(compose({ env: { APP_ENV: "dev", DATABASE_PATH: join(tmp, "d.db"), STORAGE_PATH: join(tmp, "d") }, profiles: { ...set, dev, prod } }));
  assert.match(problems.join(), /dev lists production host\(s\): api\.shop\.com/);
});

test("an adapter that is not registered, or reaches a host the profile does not allow, stops startup", () => {
  const withoutSqlite = { ...registry, database: { memory: registry.database.memory! } };
  assert.match(
    problemsOf(compose({ env: { APP_ENV: "local" }, profiles: set, registry: withoutSqlite })).join(),
    /database adapter "sqlite", which is not registered/,
  );
  const remote = { ...registry, database: { ...registry.database, sqlite: { hosts: ["db.remote.io"], create: registry.database.sqlite!.create } } };
  assert.match(
    problemsOf(compose({ env: { APP_ENV: "local" }, profiles: set, registry: remote })).join(),
    /reaches db\.remote\.io, which profile local does not allow/,
  );
});

test("dev and prod need their own paths from the environment", () => {
  const problems = problemsOf(compose({ env: { APP_ENV: "dev" }, profiles: set }));
  assert.match(problems.join(), /DATABASE_PATH must be set/);
  assert.match(problems.join(), /STORAGE_PATH must be set/);
});

test("dev must not reuse the local paths", () => {
  const env = { APP_ENV: "dev", DATABASE_PATH: testLocal.paths.database, STORAGE_PATH: testLocal.paths.storage };
  const problems = problemsOf(compose({ env, profiles: set }));
  assert.match(problems.join(), /must not use the local database path/);
  assert.match(problems.join(), /must not use the local storage path/);
});

test("a valid profile builds working ports", async () => {
  const r = compose({ env: { APP_ENV: "local", APP_NAME: "demo" }, profiles: set });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const { ports, app, profile } = r.value;
  assert.equal(app, "demo");
  assert.equal(profile.env, "local");
  assert.equal(ports.database.name, "sqlite");
  assert.equal((await ports.database.health()).ok, true);
  assert.equal(typeof ports.ids.next(), "string");
  assert.match(ports.clock.now(), /Z$/);
  const put = await ports.storage.put("a/b.txt", new Uint8Array([1]), { contentType: "text/plain" });
  assert.equal(put.ok, true);
});

test("the shipped dev profile builds with its paths from the environment", async () => {
  const env = { APP_ENV: "dev", DATABASE_PATH: join(tmp, "dev", "app.db"), STORAGE_PATH: join(tmp, "dev", "files") };
  const r = compose({ env });
  assert.equal(r.ok, true, JSON.stringify(r));
  if (r.ok) assert.equal((await r.value.ports.database.health()).ok, true);
});

test("composeOrThrow reports all problems in one error", () => {
  assert.throws(
    () => composeOrThrow({ env: { APP_ENV: "dev" }, profiles: set }),
    (e: unknown) => e instanceof Error && /Startup stopped\. 2 problem\(s\)/.test(e.message) && /DATABASE_PATH/.test(e.message) && /STORAGE_PATH/.test(e.message),
  );
});

test("dev is true for local and dev, false for prod, and comes only from the profile", () => {
  const paths = (name: string) => ({ DATABASE_PATH: join(tmp, `${name}.db`), STORAGE_PATH: join(tmp, `${name}-files`), PAYSTACK_SECRET_KEY: "sk_test_x", ANTHROPIC_API_KEY: "sk-ant-test", LLM_MODEL: "claude-test" });
  const local = compose({ env: { APP_ENV: "local" }, profiles: set });
  const dev = compose({ env: { APP_ENV: "dev", ...paths("flag-dev") } });
  const prod = compose({ env: { APP_ENV: "prod", ...paths("flag-prod") } });
  assert.equal(local.ok, true);
  assert.equal(dev.ok, true);
  assert.equal(prod.ok, true, JSON.stringify(prod));
  assert.equal(local.ok && local.value.dev, true);
  assert.equal(dev.ok && dev.value.dev, true);
  assert.equal(prod.ok && prod.value.dev, false);
  // No environment variable named DEV, APP_DEV or similar changes the answer.
  const forced = compose({ env: { APP_ENV: "prod", DEV: "true", APP_DEV: "1", NODE_ENV: "development", ...paths("flag-forced") } });
  assert.equal(forced.ok, true);
  assert.equal(forced.ok && forced.value.dev, false);
});

test("dev builds the none adapters, prod builds the log adapters, and the ports carry the environment name", () => {
  const paths = (name: string) => ({ DATABASE_PATH: join(tmp, `${name}.db`), STORAGE_PATH: join(tmp, `${name}-files`), PAYSTACK_SECRET_KEY: "sk_test_x", ANTHROPIC_API_KEY: "sk-ant-test", LLM_MODEL: "claude-test" });
  const dev = compose({ env: { APP_ENV: "dev", ...paths("tel-dev") } });
  const prod = compose({ env: { APP_ENV: "prod", ...paths("tel-prod") } });
  assert.equal(dev.ok, true);
  assert.equal(prod.ok, true);
  assert.equal(dev.ok && dev.value.ports.env, "dev");
  assert.equal(prod.ok && prod.value.ports.env, "prod");
  // The none adapters have no memory of what they were given.
  assert.equal(dev.ok && "reports" in dev.value.ports.reporter, false);
  assert.equal(dev.ok && "points" in dev.value.ports.metrics, false);
});

test("a prod profile with reporting switched off does not start", () => {
  const prod = { ...profiles.prod, adapters: { ...profiles.prod.adapters, reporter: "none" } };
  const problems = problemsOf(compose({ env: { APP_ENV: "prod", DATABASE_PATH: join(tmp, "p.db"), STORAGE_PATH: join(tmp, "p-files") }, profiles: { ...set, prod } }));
  assert.match(problems.join(), /adapters\.reporter: prod must report/);
});

test("the platform ports are built from the profile: local auth, fake payments and a memory limiter outside prod", () => {
  const dev = compose({ env: { APP_ENV: "dev", DATABASE_PATH: join(tmp, "plat-dev.db"), STORAGE_PATH: join(tmp, "plat-dev-files") } });
  assert.equal(dev.ok, true, JSON.stringify(dev));
  if (!dev.ok) return;
  assert.equal(dev.value.ports.auth.name, "local");
  assert.equal(dev.value.ports.payments.name, "fake");
  assert.equal(dev.value.ports.limiter.name, "memory");
});

test("prod uses paystack and the database limiter, and needs PAYSTACK_SECRET_KEY", () => {
  const env = { APP_ENV: "prod", DATABASE_PATH: join(tmp, "plat-prod.db"), STORAGE_PATH: join(tmp, "plat-prod-files") };
  const missing = problemsOf(compose({ env }));
  assert.match(missing.join(), /uses paystack, so PAYSTACK_SECRET_KEY must be set/);
  const ok = compose({ env: { ...env, PAYSTACK_SECRET_KEY: "sk_test_x", ANTHROPIC_API_KEY: "sk-ant-test", LLM_MODEL: "claude-test" } });
  assert.equal(ok.ok, true, JSON.stringify(ok));
  if (ok.ok) {
    assert.equal(ok.value.ports.payments.name, "paystack");
    assert.equal(ok.value.ports.limiter.name, "database");
  }
});

test("paystack reaches api.paystack.co, so a profile that does not allow that host does not start", () => {
  const prod = { ...profiles.prod, allowedHosts: [] };
  const problems = problemsOf(compose({ env: { APP_ENV: "prod", DATABASE_PATH: join(tmp, "h.db"), STORAGE_PATH: join(tmp, "h-files"), PAYSTACK_SECRET_KEY: "k" }, profiles: { ...set, prod } }));
  assert.match(problems.join(), /payments adapter "paystack" reaches api\.paystack\.co, which profile prod does not allow/);
});

test("the workers profile does not start without the DB binding, and the message names DB", () => {
  const problems = problemsOf(compose({ env: { APP_ENV: "workers" } }));
  assert.match(problems.join(), /DB binding must be set/);
});

test("the workers profile builds with a D1 binding, needs no paths, uses the canned model, and is not production", () => {
  const r = compose({ env: { APP_ENV: "workers" }, d1: createD1Double() });
  assert.equal(r.ok, true, JSON.stringify(r));
  if (!r.ok) return;
  assert.equal(r.value.ports.database.name, "d1");
  assert.equal(r.value.ports.storage.name, "memory");
  assert.equal(r.value.ports.llm?.name, "canned");
  assert.equal(r.value.ports.env, "workers");
  assert.equal(r.value.dev, true);
});

test("the model port is built from the profile: canned outside prod, anthropic in prod", () => {
  const dev = compose({ env: { APP_ENV: "dev", DATABASE_PATH: join(tmp, "llm-dev.db"), STORAGE_PATH: join(tmp, "llm-dev-files") } });
  assert.equal(dev.ok && dev.value.ports.llm?.name, "canned");
  const prod = compose({
    env: { APP_ENV: "prod", DATABASE_PATH: join(tmp, "llm-prod.db"), STORAGE_PATH: join(tmp, "llm-prod-files"), PAYSTACK_SECRET_KEY: "k", ANTHROPIC_API_KEY: "sk-ant-test", LLM_MODEL: "claude-test" },
  });
  assert.equal(prod.ok && prod.value.ports.llm?.name, "anthropic");
});

test("prod with anthropic needs ANTHROPIC_API_KEY and LLM_MODEL, and the problem never shows a key", () => {
  const env = { APP_ENV: "prod", DATABASE_PATH: join(tmp, "llm-miss.db"), STORAGE_PATH: join(tmp, "llm-miss-files"), PAYSTACK_SECRET_KEY: "k" };
  const problems = problemsOf(compose({ env })).join();
  assert.match(problems, /uses anthropic, so ANTHROPIC_API_KEY must be set/);
  assert.match(problems, /uses anthropic, so LLM_MODEL must be set/);
  const keyOnly = problemsOf(compose({ env: { ...env, ANTHROPIC_API_KEY: "sk-ant-secret-value" } })).join();
  assert.match(keyOnly, /LLM_MODEL must be set/);
  assert.equal(keyOnly.includes("sk-ant-secret-value"), false);
});

test("anthropic reaches api.anthropic.com, so a profile that does not allow that host does not start", () => {
  const prod = { ...profiles.prod, allowedHosts: ["api.paystack.co"] };
  const problems = problemsOf(
    compose({ env: { APP_ENV: "prod", DATABASE_PATH: join(tmp, "llm-h.db"), STORAGE_PATH: join(tmp, "llm-h-files"), PAYSTACK_SECRET_KEY: "k", ANTHROPIC_API_KEY: "k", LLM_MODEL: "m" }, profiles: { ...set, prod } }),
  );
  assert.match(problems.join(), /llm adapter "anthropic" reaches api\.anthropic\.com, which profile prod does not allow/);
});

test("llmRules reach the canned model, and none are given to the prod model", async () => {
  const rules = [{ match: "ping", reply: "pong" }];
  const local = compose({ env: { APP_ENV: "local" }, profiles: set, llmRules: rules });
  assert.equal(local.ok, true, JSON.stringify(local));
  if (local.ok) {
    const r = await local.value.ports.llm?.complete({ prompt: "ping", maxOutputTokens: 5 });
    assert.equal(r?.ok && r.value.text, "pong");
  }
  const none = compose({ env: { APP_ENV: "local" }, profiles: set });
  if (none.ok) assert.equal((await none.value.ports.llm?.complete({ prompt: "ping", maxOutputTokens: 5 }))?.ok, false);
  const prod = compose({
    env: { APP_ENV: "prod", DATABASE_PATH: join(tmp, "rules-prod.db"), STORAGE_PATH: join(tmp, "rules-prod-files"), PAYSTACK_SECRET_KEY: "k", ANTHROPIC_API_KEY: "sk-ant-test", LLM_MODEL: "claude-test" },
    llmRules: rules,
  });
  assert.equal(prod.ok && prod.value.ports.llm?.name, "anthropic");
});
