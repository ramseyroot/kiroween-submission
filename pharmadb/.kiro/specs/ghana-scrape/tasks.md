---
created: 2026-12-03
updated: 2026-12-04
---

# Implementation Plan: Ghana FDA register copy (R2b)

All tasks run one at a time in the main tree. Each task: append a `started` row to `progress.md` (time from `date -u`), then on finish tick it, append a `done` row, commit as `task(ghana-scrape/<id>): <title>`. Memory is low on this host: tasks run `pnpm typecheck`, `pnpm conformance` and their own tests, and the full `pnpm check` runs at tasks 3 and 4. Shell commands stay short and separate. Write files with the file tools, not long heredoc chains.

Deadline: Dec 4, 2026, 22:00 UTC. If time runs short, cut in this order: the recheck (2.3), the letter search in the fill (design 5, step 3). Never cut the fill or the live run.

- [x] 1. Tables, row schemas and fixtures
  - Mode: sequential
  - Writes: src/features/products/ghana-domain.ts, src/features/products/ghana-domain.test.ts, src/features/products/fixtures/ghana/*.json
  - Two collections, the row schema, status mapping and date check. Three recorded pages cut to 20 rows each (fill, a changed order of the same rows, a lookup by number) and one row with an extra field. First test live whether `order[1]` makes the order repeatable, and write the answer in `design.md` section 5.
  - _Requirements: 1.1 to 1.8, 4.4, 4.5_

- [x] 2. Certificate rule on the reader and the `scraper-ghana` profile
  - Mode: sequential
  - Writes: src/adapters/reader/fetch/index.ts, src/adapters/reader/memory/index.ts, src/adapters/reader/contract.test.ts, src/config/registry.ts, src/config/profiles.ts, src/config/compose.ts
  - _Requirements: 3.1 to 3.3, 5.3_

- [x] 3. Steps, strips and the three jobs
  - Mode: sequential
  - Writes: src/features/products/steps/**/ghana.*, src/features/products/strips/ghana.*, src/features/products/ghana-jobs.ts, src/features/products/ghana-jobs.test.ts, src/features/products/index.ts, scripts/scrape-ghana.ts, package.json
  - _Requirements: 2.1 to 2.7, 4.1 to 4.7, 6.2_

- [x] 4. Schedule, live run and docs
  - Mode: sequential
  - Writes: .github/workflows/scrape-ghana.yml, .github/workflows/scrape.yml, docs/plan/02-architecture.md, docs/plan/03-domain.md, docs/deploy.md
  - Hourly at :47, one shared concurrency group, 40,000 writes a day for each register. Run once by hand with one page, record the counts, and search a real Ghana product on the live page.
  - _Requirements: 5.1, 5.2, 6.1, 6.3_
