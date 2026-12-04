---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Cloudflare deploy

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(cloudflare-deploy/<id>): <title>`. Memory is low: run the tests of the touched folders only, and one build.

- [x] 1. D1 adapter, workers profile and the Worker environment
  - Mode: sequential
  - Writes: src/adapters/database/d1/**, src/adapters/database/contract.test.ts, src/config/registry.ts, src/config/profiles.ts, src/config/profiles.test.ts, src/config/compose.ts, src/config/compose.test.ts, src/app/runtime.ts, src/app/cloudflare-env.ts
  - Copy the adapter and the profile from the products API, with `llm: "canned"` on `workers`.
  - _Requirements: 2.1 to 2.3, 3.1 to 3.3_

- [x] 2. Build setup
  - Mode: sequential
  - Writes: package.json, pnpm-lock.yaml, pnpm-workspace.yaml, .gitignore, vite.config.ts, cloudflare.config.ts
  - The packages and scripts, then one `vinext` build.
  - _Requirements: 1.1 to 1.3, 4.1_

- [x] 3. Deploy, live check and docs
  - Mode: sequential
  - Writes: docs/deploy.md, README.md
  - Deploy, check the live URL, write `docs/deploy.md`, and put the URL in the README.
  - _Requirements: 4.2, 5.1 to 5.3_
