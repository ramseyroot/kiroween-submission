---
created: 2026-12-03
updated: 2026-12-03
---

# Implementation Plan: Products Search (R1)

All tasks run one at a time in the main tree, to save time and memory. Tasks 5 and 6 edit existing files. Every task: append a `started` row to `progress.md`, then on finish tick it, append a `done` row, and commit as `task(products-search/<id>): <title>`. Every task passes `pnpm check` (or, for tasks 1 to 4, the targeted tests plus `pnpm typecheck`) before its commit. Task 7 runs the full `pnpm check`.

If time runs short, cut in this order: demo set size (30 down to 16), the prefix path for queries under 3 letters, the e2e test's second case.

- [x] 1. Domain, collections, demo data, manifest and test ports
  - Mode: sequential
  - Writes: src/features/products/domain.ts, src/features/products/demo-data.ts, src/features/products/testing.ts, src/features/products/domain.test.ts, src/features/products/feature.json, src/features/products/feature.ts, src/features/products/index.ts
  - Schemas, the three collections, the text helpers (`cleanText`, `trigramsOf`, `editDistance`), the fixed answer wording, 30 products and 12 aliases, `makeTestPorts`, and a manifest with no routes, a feature module with the collections only, and its index. (The manifest check R45 needs all three before the first commit.)
  - _Requirements: 1.1, 1.2, 1.5, 1.6, 2.3_

- [x] 2. Strip products.save
  - Mode: sequential
  - Writes: src/features/products/steps/pure/products.parseProduct.ts, src/features/products/steps/pure/products.parseProduct.test.ts, src/features/products/steps/db/products.upsert.ts, src/features/products/steps/db/products.reindex.ts, src/features/products/strips/products.save.strip.ts, src/features/products/strips/products.save.strip.test.ts
  - Save twice updates. Missing source rejected. Tokens rebuilt.
  - _Requirements: 1.3, 1.4, 3.9_

- [x] 3. Strip products.lookup
  - Mode: sequential
  - Writes: src/features/products/steps/pure/products.parseLookup.ts, src/features/products/steps/pure/products.parseLookup.test.ts, src/features/products/steps/db/products.getById.ts, src/features/products/strips/products.lookup.strip.ts, src/features/products/strips/products.lookup.strip.test.ts
  - Found, not found, case and dash tolerance, bad country.
  - _Requirements: 2.1 to 2.5_

- [x] 4. Strip products.search
  - Mode: sequential
  - Writes: src/features/products/steps/pure/products.parseSearch.ts, src/features/products/steps/pure/products.parseSearch.test.ts, src/features/products/steps/pure/products.rank.ts, src/features/products/steps/pure/products.rank.test.ts, src/features/products/steps/db/products.expandAliases.ts, src/features/products/steps/db/products.findCandidates.ts, src/features/products/strips/products.search.strip.ts, src/features/products/strips/products.search.strip.test.ts
  - Typos, aliases, reg number first, filters, short query, no match, same results on memory and sqlite.
  - _Requirements: 3.1 to 3.10_

- [x] 5. Require a country in search
  - Mode: sequential
  - Writes: src/features/products/steps/pure/products.parseSearch.ts, src/features/products/steps/pure/products.parseSearch.test.ts, src/features/products/strips/products.search.strip.test.ts
  - A search without a country is a `validation` error naming `NG, GH`. Tests name a country in every search, and one test checks that NG and GH never mix.
  - _Requirements: 3.6_

- [x] 6. Feature module, endpoints, routes and enabling
  - Mode: sequential
  - Writes: src/features/products/feature.ts, src/features/products/feature.json, src/features/products/index.ts, src/features/products/endpoints.ts, src/app/features.ts, src/app/api/v1/products/[country]/[regNo]/route.ts, src/app/api/v1/search/route.ts
  - `pnpm feature enable products --yes` writes `src/app/features.ts` and the two route stubs. `seed` calls `products.save`.
  - _Requirements: 1.1, 1.5, 4.1, 4.4_

- [x] 7. End-to-end test, disable check and final check
  - Mode: sequential
  - Writes: tests/products.e2e.test.ts, docs/generated/catalog.md, docs/generated/catalog.json, .kiro/specs/products-search/progress.md
  - A call with an API key through `handleApi` for lookup and search, with the network blocked. `pnpm feature disable products` then build, then enable again. Regenerate the catalog. Full `pnpm check`.
  - _Requirements: 4.1 to 4.4_
