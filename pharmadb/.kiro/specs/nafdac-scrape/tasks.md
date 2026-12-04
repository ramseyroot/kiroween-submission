---
created: 2026-12-03
updated: 2026-12-03
---

# Implementation Plan: NAFDAC register copy (R2)

All tasks run one at a time in the main tree. Each task: append a `started` row to `progress.md` (time from `date -u`), then on finish tick it, append a `done` row, commit as `task(nafdac-scrape/<id>): <title>`. Memory is low on this host: tasks run `pnpm typecheck`, `pnpm conformance` and their own tests, and the full `pnpm check` runs at tasks 4 and 6. Shell commands stay short and separate.

Deadline: Dec 4, 2026, 22:00 UTC. If time runs short, cut in this order: the recheck by number (2.3 b), the GitHub Actions workflow (run by hand instead). Never cut the fill or the live run.

- [x] 1. Tables, row schemas and fixtures
  - Mode: sequential
  - Writes: src/features/products/domain.ts, src/features/products/fixtures/greenbook/*.json, src/features/products/domain.test.ts
  - Eight collections, the Greenbook row schema, three recorded pages (fill page, newest page, updated page) cut to 20 rows each, and one row with an extra field.
  - _Requirements: 1.1 to 1.8_

- [x] 2. Register reader port and adapters
  - Mode: sequential
  - Writes: src/ports/reader.ts, src/adapters/reader/**, src/lib/step.ts, tests/lib/step.test.ts, tests/lib/strip.test.ts, src/config/registry.ts, src/config/profiles.ts, src/config/compose.ts, src/test-utils/ports.ts
  - _Requirements: 2.6, 4.4_

- [x] 3. D1 over HTTP and the scraper profile
  - Mode: sequential
  - Writes: src/adapters/database/d1/d1-http.ts, src/adapters/database/d1/d1-http.test.ts, src/config/registry.ts, src/config/profiles.ts, src/config/compose.ts
  - The test uses a fake HTTP server on 127.0.0.1.
  - _Requirements: 4.2_

- [x] 4. Steps, strips and the three jobs
  - Mode: sequential
  - Writes: src/features/products/steps/**/nafdac.*, src/features/products/strips/nafdac.*, src/features/products/jobs.ts, src/features/products/jobs.test.ts, src/features/products/index.ts, scripts/scrape.ts, package.json
  - _Requirements: 2.1 to 2.7, 3.1 to 3.4, 5.2_

- [x] 5. The schedule
  - Mode: sequential
  - Writes: .github/workflows/scrape.yml
  - Every 6 hours and by hand. Needs a GitHub repository and the three secrets.
  - _Requirements: 4.3_

- [x] 6. Live run and docs
  - Mode: sequential
  - Writes: docs/plan/02-architecture.md, docs/plan/03-domain.md, docs/deploy.md
  - Run `pnpm scrape` once on the live database. Record counts. Search a real product on the live page.
  - _Requirements: 5.1, 5.3_
