---
created: 2026-12-03
updated: 2026-12-03
---

# Progress: cloudflare-deploy

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-03 17:30 | plan | done | this | requirements.md, design.md, change-plan.md (draft), tasks.md | User reviews the requirements (4 proposed items), the design (2 open items) and the plan. Then the agent activates the plan and starts task 1 |
| 2026-12-03 17:40 | plan | checkpoint | | change-plan.md | User reviewed the plan and said to proceed. Plan activated by the agent under the delegation |
| 2026-12-03 17:50 | 1 | started | | src/adapters/database/d1/index.ts, errors.ts, d1-types.ts, d1-double.ts, d1.test.ts | D1 adapter. Design refinement: batch pre-checks all ops against the database and an in-memory overlay, so the failing op is named exactly (not only likely). The seed for the live demo will be loaded from a SQL dump, because the free plan limits queries per request |
| 2026-12-03 18:05 | plan | checkpoint | | change-plan.md, tasks.md | Small amendment: the contract suite checks the adapter name against [memory, sqlite], so task 1 also edits src/adapters/database/contract.test.ts (adds d1) and is sequential |
| 2026-12-03 18:10 | 1 | done | this | src/adapters/database/d1/{index,errors,d1-types,d1-double,d1.test}.ts, contract.test.ts (d1 accepted as a name). 50 tests: the full contract suite, error map table, atomic batch with the exact failing op, query budget (60 creates in 3 queries) | Task 2: settings, profiles, registry, Worker env |
| 2026-12-03 18:30 | 2 | started | | src/config/registry.ts, profiles.ts, compose.ts, compose.test.ts, profiles.test.ts, src/app/runtime.ts, src/app/cloudflare-env.ts | Task 1 could not be committed alone: rule R44 needs the d1 adapter registered, and the registry is task 2. Tasks 1 and 2 will be committed together after pnpm check passes |
| 2026-12-03 18:35 | plan | checkpoint | | requirements.md, design.md, change-plan.md, tasks.md | Plan change before editing profiles: a new `workers` profile instead of changing `dev` (changing dev breaks the dev and runtime tests, which use SQLite). Demo data is loaded from a SQL dump, not by the seed, because of the free plan query limit. Consistent with the user's approval of the demo profile as `dev` or a new one: user to confirm in the report |
| 2026-12-03 18:55 | 2 | done | this | src/config/registry.ts, profiles.ts, compose.ts, compose.test.ts, profiles.test.ts, src/app/runtime.ts, src/app/cloudflare-env.ts (36 config and runtime tests pass; conformance clean) | Task 3: Worker build files. Tasks 1 and 2 are committed together because R44 needs the registry line before the d1 adapter folder can pass the check |
| 2026-12-03 19:00 | 3 | started | | package.json, pnpm-lock.yaml, pnpm-workspace.yaml, .gitignore, vite.config.ts, cloudflare.config.ts | vinext init with no caching, no images, no prerender |
| 2026-12-03 19:15 | 3 | done | this | package.json, pnpm-lock.yaml, pnpm-workspace.yaml (workerd allowed), .gitignore, vite.config.ts, cloudflare.config.ts (D1 binding DB, APP_ENV=workers, APP_NAME). Build works (pnpm build:vinext). typecheck and conformance clean. The full pnpm check runs once at the end of task 4 because the host is short of memory and the tests take about 5 minutes | Task 4: run the Worker locally |
| 2026-12-03 19:20 | plan | checkpoint | | tasks.md, change-plan.md | Task 4 also writes scripts/demo-dump.ts: the live demo needs a demo API key and the data as SQL. The seed cannot run at the first request on the free plan, and a key cannot be made from outside the Worker |
| 2026-12-03 19:25 | 4 | started | | scripts/demo-dump.ts, docs/deploy.md, progress.md | Dump script, then run the built Worker in workerd with a local D1 |
| 2026-12-03 19:50 | 4 | done | this | scripts/demo-dump.ts, docs/deploy.md. Built Worker run in workerd with local D1: 401 without key (and tables created by the d1 adapter), lookup found, typo search found (score 80), alias search found, no country 400. The registry's node:sqlite import did not break the Worker (risk 2 cleared). The demo dump merged into the adapter's own tables without errors (schemas match) | Task 5: deploy, needs the owner's Cloudflare login (cf auth whoami says not logged in) |
| 2026-12-03 18:12 | note | correction | | progress.md | Rows from task 1 'done' onward carry times I typed by hand, and several are later than the real time (the real time of the task 4 commit is 18:11 UTC). Commit times in git are right. Rows are append-only, so this row is the correction |
| 2026-12-03 18:20 | 5 | started | | docs/deploy.md, progress.md | Owner logged in (cf auth whoami: authenticated). Deploying with pnpm deploy:vinext |
| 2026-12-03 18:30 | 5 | done | this | docs/deploy.md. Deployed to https://nafdac-fda-api.kampuscrave.workers.dev, D1 nafdac-fda-db created by the deploy, demo data loaded (9 batches, no errors). Six requests checked on the public address: 401 without key, lookup found, typo search found, alias search found, no country 400, not found 200 | R3 complete. Demo key is in .cloudflare/demo-key.txt (owner only) |
