---
created: 2026-12-03
updated: 2026-12-03
---

# Implementation Plan: PharmaDB brand, no demo data, SEO (F5)

All tasks run one at a time in the main tree. Each task: append a `started` row to `progress.md` (time from `date -u`), then on finish tick it, append a `done` row, commit as `task(pharmadb-brand/<id>): <title>`. Memory is low: tasks 1 to 3 run `pnpm typecheck`, `pnpm conformance` and their own tests. The full `pnpm check` runs at tasks 3 and 4. Run the shell commands short and separate.

Deadline: Dec 4, 2026, 22:00 UTC. If time runs out, cut in this order: JSON-LD, the Open Graph card, the `/ng` and `/gh` pages. Never cut task 1 or the deploy.

- [x] 1. Remove demo data and its wording
  - Mode: sequential
  - Writes: src/features/products/demo-data.ts, src/features/products/seed-data.ts, src/features/products/feature.ts, src/features/products/domain.ts, src/features/products/domain.test.ts, src/features/products/strips/products.save.strip.test.ts, src/features/products/strips/products.lookup.strip.test.ts, src/features/products/strips/products.search.strip.test.ts, src/features/products/steps/pure/products.rank.test.ts, src/features/products/steps/pure/products.parseProduct.test.ts, src/features/products/ui/check-view.ts, src/features/products/ui/check-view.test.ts, src/features/products/ui/CheckPage/CheckPage.tsx, src/features/products/ui/CheckPage/CheckPage.stories.tsx, tests/e2e/products.test.ts, scripts/demo-dump.ts, docs/deploy.md
  - _Requirements: 2.1 to 2.4, 2.6_

- [x] 2. PharmaDB design C and Kiro logo
  - Mode: sequential
  - Writes: src/features/products/ui/CheckPage/CheckPage.tsx, src/features/products/ui/CheckPage/ResultCard.tsx, src/features/products/page.tsx, src/features/products/ui/CheckPage/CheckPage.stories.tsx, src/features/products/ui/KiroLogo.tsx, src/features/products/ui/check-view.ts, src/features/products/ui/check-view.test.ts, src/app/layout.tsx, README.md
  - _Requirements: 1.1 to 1.4, 2.5_

- [x] 3. SEO
  - Mode: sequential
  - Writes: src/app/layout.tsx, src/app/robots.ts, src/app/sitemap.ts, src/app/ng/page.tsx, src/app/gh/page.tsx, src/app/opengraph-image.png, src/features/products/page.tsx, src/features/products/feature.json, src/features/products/index.ts
  - _Requirements: 3.1 to 3.8_

- [x] 4. Deploy, look at the live site, Lighthouse
  - Mode: sequential
  - Writes: docs/deploy.md, docs/plan/01-brief.md, docs/plan/02-architecture.md
  - Full `pnpm check`, `pnpm deploy:vinext`, then screenshots at 360 and 1200 px in both schemes and a Lighthouse run. Record the scores in `progress.md`.
  - _Requirements: 4.1 to 4.3_
