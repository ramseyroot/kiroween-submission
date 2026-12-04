---
status: done
created: 2026-12-03
updated: 2026-12-04
---

# Change Plan: Ghana FDA register copy (R2b)

The catalog (`docs/generated/catalog.md`) was read. No existing step or strip is widened. `products.save` is reused as it is. No `nafdac.*` step is reused: Ghana has two tables, not six, and a different request, so each Ghana step has its own input, output and permissions.

## Strips

| Strip | Mode | Steps |
|---|---|---|
| `products.save` | reuse | unchanged |
| `ghana.fetchPage` | new | `api.ghana.fetchPage`, `pure.ghana.splitRows` |
| `ghana.store` | new | `db.ghana.store` |
| `ghana.readState` | new | `db.ghana.readState` |
| `ghana.writeState` | new | `db.ghana.writeState` |
| `ghana.countProducts` | new | `db.ghana.countProducts` |
| `ghana.listExpired` | new | `db.ghana.listExpired` |
| `ghana.markChecked` | new | `db.ghana.markChecked` |
| `ghana.logRun` | new | `db.ghana.logRun` |
| `ghana.dayWrites` | new | `db.ghana.dayWrites` |

## Steps

All new, none used by another feature, so none goes to `src/shared/`: `api.ghana.fetchPage`, `pure.ghana.splitRows`, `db.ghana.store`, `db.ghana.readState`, `db.ghana.writeState`, `db.ghana.countProducts`, `db.ghana.listExpired`, `db.ghana.markChecked`, `db.ghana.logRun`, `db.ghana.dayWrites`.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/products/ghana-domain.ts | 3 | Add the `filtered` count (the register's `recordsFiltered`) to the page, split and stored schemas. The letter search needs it. Created in task 1 |
| src/features/products/feature.ts | 1 | Add the two `ghana_*` collections to the feature's collections, so the migration creates them |
| src/adapters/reader/fetch/index.ts | 2 | Allow skipping the certificate check for hosts named when the adapter is built, one request at a time. Every other host still refused |
| src/adapters/reader/memory/index.ts | 2 | Same rule, so the contract tests cover it |
| src/adapters/reader/contract.test.ts | 2 | Test: insecure allowed for the listed host, refused for any other |
| src/config/registry.ts | 2 | Pass the profile's insecure hosts to the reader adapter. Add the Ghana host to `REGISTER_HOSTS` |
| src/config/profiles.ts | 2 | New profile `scraper-ghana`. `scraper` unchanged |
| src/config/compose.ts | 2 | Pass the insecure hosts when building the reader |
| src/features/products/index.ts | 3 | Export the Ghana job runner |
| package.json | 3 | `scrape:ghana` script |
| .github/workflows/scrape.yml | 4 | Add `SCRAPE_WRITE_BUDGET: "40000"` and the shared concurrency group name |
| docs/plan/02-architecture.md | 4 | Ghana scrape runs in GitHub Actions, as decided |
| docs/plan/03-domain.md | 4 | The `ghana_*` tables |
| docs/deploy.md | 4 | Secrets and workflow |

New files: `src/adapters/reader/fetch-ghana/**` (the profile rule R25 wants one adapter folder per adapter name; it wraps the fetch adapter for the one host), `src/features/products/ghana-domain.ts` and its test, `src/features/products/fixtures/ghana/*.json`, `src/features/products/steps/**/ghana.*.ts` and tests, `src/features/products/strips/ghana.*.strip.ts` and tests, `src/features/products/ghana-jobs.ts` and its test, `scripts/scrape-ghana.ts`, `.github/workflows/scrape-ghana.yml`.

`src/features/products/domain.ts` does not change.
