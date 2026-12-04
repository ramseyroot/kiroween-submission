---
status: done
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 dropped normalize and trigrams steps, manifest files moved into task 1, country required in search (task 5); user approved
---

# Change Plan: Products Search (R1)

The catalog (`docs/generated/catalog.md`) was read. It has steps for `accounts`, `billing`, `api-keys`, `usage` and `profile`. None matches a product step (different names, inputs and permissions), so nothing is reused. Every step and strip is `new`. Nothing existing is changed.

## Strips in this spec

- products.save
- products.lookup
- products.search

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| pure.products.parseProduct | new | products.save | | Checks a product before saving | |
| pure.products.parseLookup | new | products.lookup | | Checks country and number | |
| pure.products.parseSearch | new | products.search | | Checks the query and filters | |
| pure.products.rank | new | products.search | | Scores and orders candidates | |
| db.products.upsert | new | products.save | | Creates or updates one product | |
| db.products.reindex | new | products.save | | Replaces one product's tokens | |
| db.products.getById | new | products.lookup | | Reads one product | |
| db.products.expandAliases | new | products.search | | Adds alias words | |
| db.products.findCandidates | new | products.search | | Finds products sharing 3-letter pieces | |

No step is shared by two strips. Text cleaning and 3-letter pieces are plain functions in `domain.ts` (amended 2026-12-03: a generic step cannot carry a product or a query through a strip, so the first plan's two shared steps were dropped).

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/products/steps/pure/products.parseSearch.ts | 5 | Requirement 3.6: a missing country is a validation error |
| src/features/products/steps/pure/products.parseSearch.test.ts | 5 | Same |
| src/features/products/strips/products.search.strip.test.ts | 5 | Every search names a country |
| src/features/products/feature.json | 6 | Task 1 creates it with no routes. Task 5 adds the two route stubs |
| src/features/products/feature.ts | 6 | Task 1 creates it with collections only. Task 5 adds `seed` and the endpoints |
| src/features/products/index.ts | 6 | Task 1 creates it. Task 5 exports the endpoints |
| src/app/features.ts | 6 | `pnpm feature enable products --yes` adds one import line and one entry line |

`src/app/features.ts` is outside the guarded folders. It is listed so the plan is complete. Every other file is new. Generated files (`docs/generated/catalog.*`) are rewritten by `pnpm conformance --write-catalog`.

## Affected strip tests

- src/features/products/strips/products.search.strip.test.ts

`pure.products.parseSearch` is `modify` in the sense that its output rules change (a new error), and only `products.search` uses it. Its input and output schemas do not change.
