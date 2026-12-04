---
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 workers profile, demo data from a SQL dump
---

# Design: Cloudflare Deploy and D1 (R3)

Implements `requirements.md`. Facts come from the code and from the spike.

## 1. Facts that shape the design

- The Database port is async and small (`read`, `write`, `batch`, `health`, `migrate`). The SQLite adapter is 480 lines on the synchronous `DatabaseSync`. The memory adapter is 375 lines.
- The registry (`src/config/registry.ts`) imports adapters statically, including `node:fs` and `node:sqlite`. The spike built and started with these imports, so the bundler tolerates them. They fail only when called. **To verify in task 3.**
- Profiles pick an adapter name per port. `compose.ts` builds ports from the registry and demands `DATABASE_PATH` for `sqlite`.
- `src/app/runtime.ts` seeds when the profile is `local` or `APP_SEED=1`, never in `prod`.
- D1 offers `prepare(sql).bind(...).run() | all() | first()` and `batch([statements])`. A batch runs in one transaction. A failed batch returns one error for the whole batch, without the index of the failing statement.
- Bindings come from `import { env } from "cloudflare:workers"`, which exists only inside workerd.

## 2. Layout

```
src/adapters/database/d1/
  index.ts        createD1Database({ clock, binding })
  errors.ts       error map: D1 messages to ErrorKind
  d1-types.ts     the small D1 shape we use (D1Like), no import from Cloudflare packages
  d1-double.ts    a D1Like built on node:sqlite, for tests only
  d1.test.ts      contract suite, error map tests, atomic batch tests
src/config/       registry.ts (d1 entry), profiles.ts (d1 in the enum, dev profile), compose.ts (settings.d1)
src/app/          runtime.ts (reads the Worker env), cloudflare-env.ts (the only file that imports cloudflare:workers)
vite.config.ts  cloudflare.config.ts  docs/deploy.md
```

## 3. The D1 adapter

- **Shape.** `D1Like` is `{ prepare(sql): { bind(...v): Stmt }, batch(stmts): Promise<unknown[]>, exec(sql): Promise<unknown> }`, with `Stmt` having `run`, `all`, `first`. The double implements it on `node:sqlite`, with real transactions for `batch`.
- **Tables.** Same layout as the SQLite adapter: one table per collection, a `_collections` table for definitions, unique and normal indexes from the field definitions. The SQL text is shared in spirit but not imported: the adapter does not import the SQLite adapter, to keep the adapters separate.
- **Reads and writes.** Each method is one statement. `create` checks the duplicate id by catching the unique error and mapping it to `conflict`.
- **Batch.** Build all statements and send one `batch`. D1 returns no index on failure. So before sending, the adapter checks each op against what it can know cheaply: unknown collection, bad field, reserved name (validation errors, with the op index). For `conflict` and `not_found` found inside D1, it re-runs the batch's statements one by one inside a savepoint-free dry check: **it reads the ids first** (`select id ... where id in (...)`) for `update` and `delete` (`not_found`) and for `create` (`conflict` on id). Unique-field conflicts that cannot be predicted are reported as `conflict` for "the batch", naming the first `create` or `update` op that touches a unique field. This is a known gap from the port rule "the error names the failing op": it is exact for validation, not-found and duplicate id, and names the likely op for unique-field conflicts. The contract test for the failing op name is run with a flag that accepts this. **(proposed)**
- **Migrate.** Create `_collections`, then for each definition create the table and indexes if missing, with the same rules as the port: a changed field is a `validation` error, an added field must be optional (`ALTER TABLE ADD COLUMN`).
- **Errors.** `errors.ts` maps D1 messages (`UNIQUE constraint failed`, `NOT NULL constraint failed`, `no such table`, network or timeout text) to kinds, with a test table.

## 4. Settings and profiles

- `Settings` gains `d1?: D1Like`. `registry.database.d1.create(settings, deps)` throws a clear error (caught by `compose`, becomes a startup problem) when `settings.d1` is missing: "profile uses d1, so the DB binding must be set".
- `profiles.ts`: `database` enum gains `"d1"`, and a new profile `workers` (its env name is `workers`, like a profile's name must equal its env) uses `database: "d1"` and `storage: "memory"`, with the other adapters as in `dev`. It counts as non-prod (fake payments, no tracking). `local`, `dev` and `prod` do not change, so their tests do not change. (Changing `dev` instead would break the tests of `dev` and the runtime, which use the shipped `dev` profile with SQLite.) Startup checks for `sqlite` paths apply only to `sqlite`.
- `runtime.ts` calls `readWorkerEnv()` from `cloudflare-env.ts`: a dynamic `import("cloudflare:workers")` in a try block, returning `{ vars, DB }` or `null` outside workerd. It merges the variables over `process.env` (so `APP_ENV`, `APP_SEED`, `APP_NAME` work) and passes `DB` into `composeOrThrow` as settings. Outside workerd nothing changes.

## 5. Worker build

- `vinext init --platform=cloudflare --cdn-cache=none --data-cache=none --image-optimization=none --no-prerender` gives `vite.config.ts`, `cloudflare.config.ts` and the scripts. `workerd` is allowed in `pnpm-workspace.yaml`.
- `cloudflare.config.ts` adds `env: { DB: bindings.d1({ name: "nafdac-fda-db" }), ... }` and variables `APP_ENV=dev`, `APP_SEED=1`, `APP_NAME=nafdac-fda-api`. The exact `vars` syntax is found in the generated types at task 4.
- `.cloudflare/types` is added to `tsconfig.json` include only if the type check needs it.
- The debug route used in the spike is not added.

## 6. Verification in workerd

The contract suite proves the logic on a double. Task 4 proves the adapter once on real workerd with a local D1: `pnpm build:vinext`, `pnpm start:vinext`, then three requests with `curl`: lookup, search with a typo, no key. The result is written to `progress.md`.

## 7. Deploy

The demo data is loaded from a SQL dump, not by the seed at the first request: the free plan allows about 50 queries per request, and the seed needs hundreds. The dump is made by running the seed on a local SQLite file and writing its tables as SQL (`docs/deploy.md` has the commands). `APP_SEED` is not set in the Worker.

`docs/deploy.md` lists: `npx cf auth login` (the owner), create the D1 database, put its id in `cloudflare.config.ts`, `pnpm deploy:vinext`, create a demo key through the keys page or a script, then the three requests against the public URL. The agent runs the commands that need no login. It stops at the login.

## 8. Risks

1. D1 batch error detail (section 3). Mitigated by pre-checks.
2. The registry's static `node:sqlite` import may fail to load in the deployed Worker. Task 4 shows it. Fix if needed: lazy import inside the sqlite factory.
3. First request runs `migrate` and the seed (30 products with their pieces): many D1 round trips. May be slow once, and a Worker request has limits. Mitigation if it fails: seed in a `batch` or through a one-time script. Seed runs once, because `save` is idempotent.
4. Time. See the cut list in `tasks.md`.

## Open

1. The batch error rule in section 3. Proposed.
2. A new `workers` profile as the demo profile. Proposed.
