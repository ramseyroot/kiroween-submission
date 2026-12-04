---
created: 2026-12-03
updated: 2026-12-03
---

# Implementation Plan: Cloudflare Deploy and D1 (R3)

All tasks run one at a time in the main tree. Tasks 2 and 3 edit existing files. Every task: append a `started` row to `progress.md`, then on finish tick it, append a `done` row, and commit as `task(cloudflare-deploy/<id>): <title>`. Every task passes `pnpm check` before its commit. Memory on this host is low, so run only that full check once per task.

Time is short (deadline Dec 4, 2:00 PM PT). If it runs out, cut in this order: the unique-field batch naming (section 3 of the design), the `docs/deploy.md` detail, the third local request. Never cut the real-runtime proof in task 4.

- [x] 1. The D1 adapter, its error map, its test double and the contract run
  - Mode: sequential
  - Writes: src/adapters/database/contract.test.ts, src/adapters/database/d1/index.ts, src/adapters/database/d1/errors.ts, src/adapters/database/d1/d1-types.ts, src/adapters/database/d1/d1-double.ts, src/adapters/database/d1/d1.test.ts
  - Edits one existing file (the adapter name check in the contract suite), so it runs in the main tree. Contract suite passes. Atomic batch, failing op named for validation, not found and duplicate id. Error map table.
  - _Requirements: 1.1 to 1.6_

- [x] 2. Settings, profiles, registry and the Worker environment
  - Mode: sequential
  - Writes: src/config/registry.ts, src/config/profiles.ts, src/config/compose.ts, src/config/compose.test.ts, src/config/profiles.test.ts, src/app/runtime.ts, src/app/cloudflare-env.ts
  - `d1` registered. New `workers` profile on `d1` and memory storage. A missing binding stops startup with a message naming `DB`. Variables read from the Worker environment. `src/app/runtime.test.ts` still passes.
  - _Requirements: 2.1 to 2.6_

- [x] 3. Worker build files and scripts
  - Mode: sequential
  - Writes: package.json, pnpm-lock.yaml, pnpm-workspace.yaml, .gitignore, vite.config.ts, cloudflare.config.ts
  - `vinext init` with the flags in requirement 3.1. D1 binding and variables in `cloudflare.config.ts`. `pnpm check` passes. The `next` scripts still work.
  - _Requirements: 3.1 to 3.4_

- [x] 4. Prove it in workerd, locally
  - Mode: sequential
  - Writes: scripts/demo-dump.ts, docs/deploy.md, .kiro/specs/cloudflare-deploy/progress.md
  - A script that seeds a temporary local database, creates the demo API key (written to `.cloudflare/demo-key.txt`, which git ignores) and writes the data as SQL (`.cloudflare/demo-data.sql`). `pnpm build:vinext`, `pnpm start:vinext`, then a lookup, a search with a typo and a request without a key. Record the three responses. Fix the registry's `node:sqlite` import in a follow-up task if it blocks (risk 2).
  - _Requirements: 1.7, 3.5_

- [x] 5. Deploy
  - Mode: sequential
  - Writes: docs/deploy.md, .kiro/specs/cloudflare-deploy/progress.md
  - Needs the owner's Cloudflare login. The agent stops there and says which command to run. After the deploy, record the three requests on the public URL and create the demo key for the owner.
  - _Requirements: 4.1 to 4.4_
