---
status: done
created: 2026-12-03
updated: 2026-12-03
---

# Change Plan: NAFDAC register copy (R2)

The catalog (`docs/generated/catalog.md`) was read. No existing step or strip is widened. `products.save` is reused as it is.

## Strips

| Strip | Mode | Steps |
|---|---|---|
| `products.save` | reuse | unchanged |
| `nafdac.fetchPage` | new | `api.nafdac.fetchPage`, `pure.nafdac.splitRows` |
| `nafdac.store` | new | `db.nafdac.store` |
| `nafdac.readState` | new | `db.nafdac.readState` |
| `nafdac.writeState` | new | `db.nafdac.writeState` |
| `nafdac.listExpired` | new | `db.nafdac.listExpired` |
| `nafdac.markChecked` | new | `db.nafdac.markChecked` |
| `nafdac.logRun` | new | `db.nafdac.logRun` |
| `nafdac.dayWrites` | new | `db.nafdac.dayWrites` |

## Steps

All new: `db.nafdac.dayWrites` (reads the writes already made today, for the daily budget), `api.nafdac.fetchPage`, `pure.nafdac.splitRows`, `db.nafdac.store`, `db.nafdac.readState`, `db.nafdac.writeState`, `db.nafdac.listExpired`, `db.nafdac.markChecked`, `db.nafdac.logRun`. None is used by another feature, so none goes to `src/shared/`.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/products/domain.ts | 1 | Add the eight collections and the Greenbook row schemas. Existing collections unchanged |
| src/features/products/index.ts | 4 | Export the job runner |
| src/features/products/feature.json | 4 | Nothing new is routed. Listed only in case the feature tool rewrites it |
| src/lib/step.ts | 2 | Add `reader` to `Ports`, to `PortName` and to the step context (a step gets it only when it names it in `uses`) |
| tests/lib/step.test.ts | 2 | Its hand-built ports get the reader |
| tests/lib/strip.test.ts | 2 | Its hand-built ports get the reader |
| src/config/registry.ts | 2, 3 | Reader adapters; d1 over HTTP for the `scraper` profile |
| src/config/profiles.ts | 2, 3 | The `scraper` profile and the reader adapter setting on every profile (memory/fixture for tests and local) |
| src/config/compose.ts | 2, 3 | Build the reader (task 2). Pass the HTTP settings to the d1 adapter (task 3) |
| src/test-utils/ports.ts | 2 | The fixture reader in test ports |
| package.json | 4 | `scrape` script |
| src/ports/reader.ts | 4 | 429 is `rate_limited`, 401/403 `unauthorized` (steps-api rule) |
| src/adapters/reader/contract.test.ts | 4 | Same |
| src/adapters/reader/fetch/index.ts | 4 | Same |
| src/adapters/reader/memory/index.ts | 4 | Same |
| src/features/products/jobs.ts | 6 | Writes per index entry measured live: 46, not 27 |
| docs/plan/02-architecture.md | 6 | The scraper runs in Node, not the Worker (design section 1) |
| docs/plan/03-domain.md | 6 | The copy tables, and `missing_since` in place of two missed runs for NAFDAC |
| docs/deploy.md | 6 | Secrets and the schedule |

New files: `src/ports/reader.ts`, `src/adapters/reader/fetch/index.ts`, `src/adapters/reader/memory/index.ts` (tests put recorded pages into it), `src/adapters/database/d1/d1-http.ts` and its test, `src/features/products/steps/**/nafdac.*.ts` and tests, `src/features/products/strips/nafdac.*.strip.ts` and tests, `src/features/products/jobs.ts` and its test, `src/features/products/fixtures/greenbook/*.json`, `scripts/scrape.ts`, `.github/workflows/scrape.yml`.

The exact list of config files is confirmed when task 2 starts. Anything extra is added here before it is edited.

## Affected strip tests

`products.save` (it now also gets real-shaped Greenbook products in the new job tests; its own tests are unchanged).

**Plan edit 1 (2026-12-03, task 2):** the reader port needs `src/lib/step.ts` and `tests/lib/step.test.ts`. The fixture adapter is a `memory` adapter that tests fill with recorded pages. A step `db.nafdac.dayWrites` is added for the daily budget (design section 7).

**Plan edit 2 (2026-12-03, task 4):** `db.nafdac.markMissing` became `db.nafdac.markChecked`: it sets `checked_at` on every recheck and `missing_since` only when Greenbook no longer has the number, so the recheck takes the longest unchecked products first. The product record id is the product id padded to 8 digits, so the copy lists in id order; `product_id` keeps the number. The fetch reader maps 429 to `rate_limited` and 401/403 to `unauthorized` (steps-api rule).
