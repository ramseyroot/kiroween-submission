---
created: 2026-12-03
updated: 2026-12-04
---

# Progress: ghana-scrape

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-03 23:58 | plan | done | this | requirements.md, design.md, change-plan.md (draft), tasks.md | User reviews the proposed items. Then the agent activates the plan and starts task 1 |
| 2026-12-03 23:59 | 1 | started | | ghana-domain.ts, fixtures/ghana | change plan set to active |
| 2026-12-04 00:08 | 1 | done | this | src/features/products/ghana-domain.ts (+test), fixtures/ghana, feature.ts | Order by registration_number then product_name is stable except for tied rows (design 5). conformance and typecheck passed, 6 tests passed |
| 2026-12-04 00:08 | 2 | started | | reader adapters, profiles, registry | |
| 2026-12-04 00:10 | 2 | done | this | src/adapters/reader/{fetch,memory}/index.ts and tests, src/config/registry.ts, src/config/profiles.ts | Insecure TLS only for verifypermit.fdaghana.gov.gh via node:https per request; profile scraper-ghana, reader fetch-ghana. compose.ts needed no change. typecheck and 55 reader and config tests passed; conformance failed only on doc dates, fixed |
| 2026-12-04 00:13 | 2 | done | this | src/adapters/reader/fetch-ghana/** (new), src/config/registry.ts | R25 needs a folder per adapter name, so fetch-ghana wraps the fetch adapter. conformance passed, 11 contract tests passed |
| 2026-12-04 00:13 | 3 | started | | steps, strips, ghana-jobs.ts, scripts/scrape-ghana.ts | |
| 2026-12-04 01:13 | 3 | done | this | ghana.* steps (9 db, api, pure) and strips, ghana-jobs.ts, scripts/scrape-ghana.ts, package.json, index.ts, ghana-domain.ts (filtered), catalog | Full pnpm check passed (tests 854 s). 24 jobs tests on memory and sqlite, 24 step tests. Known limit: two products with the same registration number share one index entry (the copy keeps both) |
| 2026-12-04 01:13 | 4 | started | | workflows, docs | |
| 2026-12-04 01:20 | 4 | done | this | .github/workflows/scrape-ghana.yml, scrape.yml (budget 40000), docs/plan/02-architecture.md, 03-domain.md, docs/deploy.md | Live run 47241645129: 1 page, 100 saved and indexed, 4,746 writes, 0 unknown fields, 0 errors, short 0. Live search azithromicin in GH finds gh-500mg (source ghana-fda, tlsVerified false); NG answers its own products. Full pnpm check passed at task 3 |
