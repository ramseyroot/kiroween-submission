---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Companies

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(companies/<id>): <title>`. Run the conformance check and the task's tests before each commit.

If time runs short before the contest deadline, cut in this order: the profile form page (task 7, part), the seed's no-account rows' variety. Do not cut the list, the detail page, or the seed.

- [x] 1. Domain, collections and the feature files
  - Mode: sequential
  - Writes: src/features/companies/domain.ts, src/features/companies/domain.test.ts, src/features/companies/feature.json, src/features/companies/feature.ts, src/features/companies/index.ts, src/features/companies/testing.ts
  - Collections, schemas, `CARGO_TYPES`, `REGIONS`, helpers to pack and read comma lists. The feature module with no strips yet.
  - _Requirements: 1.1 to 1.7, 6.1_

- [x] 2. Pure steps: arrange, present and parseSave
  - Mode: sequential
  - Writes: src/features/companies/steps/pure/companies.arrange.ts, src/features/companies/steps/pure/companies.arrange.test.ts, src/features/companies/steps/pure/companies.present.ts, src/features/companies/steps/pure/companies.present.test.ts, src/features/companies/steps/pure/companies.parseSave.ts, src/features/companies/steps/pure/companies.parseSave.test.ts
  - Order, paging, bad cursor, the no-account tag, hidden details, the save form checks.
  - _Requirements: 2.1 to 2.5, 2.7, 3.2, 4.4, 4.5_

- [x] 3. Database steps
  - Mode: sequential
  - Writes: src/features/companies/steps/db/companies.loadAll.ts, src/features/companies/steps/db/companies.loadAll.test.ts, src/features/companies/steps/db/companies.find.ts, src/features/companies/steps/db/companies.find.test.ts, src/features/companies/steps/db/companies.loadDetails.ts, src/features/companies/steps/db/companies.loadDetails.test.ts, src/features/companies/steps/db/companies.checkOwner.ts, src/features/companies/steps/db/companies.checkOwner.test.ts, src/features/companies/steps/db/companies.saveAll.ts, src/features/companies/steps/db/companies.saveAll.test.ts
  - Each step on the memory and the sqlite database. Owner, other account, no-account company, anonymous, name taken.
  - _Requirements: 2.3, 3.1, 3.3, 4.1 to 4.3, 4.6_

- [x] 4. The three strips
  - Mode: sequential
  - Writes: src/features/companies/strips/companies.list.strip.ts, src/features/companies/strips/companies.get.strip.ts, src/features/companies/strips/companies.save.strip.ts, src/features/companies/strips/companies.strips.test.ts, src/features/companies/index.ts
  - Success, user error and internal error for each strip, on both databases. `index.ts` exports the strips, `loadAll` and `arrange`.
  - _Requirements: 2.1 to 2.7, 3.1 to 3.4, 4.1 to 4.6, 6.2_

- [x] 5. Seed
  - Mode: sequential
  - Writes: src/features/companies/seed.ts, src/features/companies/seed.test.ts, src/features/companies/feature.ts, src/features/companies/testing.ts
  - The 12 companies, the idempotent seed hook, the refusal in `prod`.
  - _Requirements: 5.1 to 5.5_

- [x] 6. API endpoints and route stubs
  - Mode: sequential
  - Writes: src/features/companies/api.ts, src/features/companies/api.test.ts, src/features/companies/feature.ts, src/features/companies/feature.json, src/features/companies/index.ts, src/app/api/v1/companies/route.ts, src/app/api/v1/companies/[id]/route.ts, src/app/features.ts
  - `GET /api/v1/companies` and `GET /api/v1/companies/:id`, public, through the API pipeline.
  - _Requirements: 2.6, 3.4, 6.6_

- [x] 7. Pages, actions and UI with stories
  - Mode: sequential
  - Writes: src/features/companies/page.tsx, src/features/companies/actions.ts, src/features/companies/actions.test.ts, src/features/companies/ui/**, src/features/companies/feature.json, src/app/companies/page.tsx, src/app/companies/[id]/page.tsx, src/app/company/page.tsx
  - The list page, the detail page and the profile form, phone first, with Storybook stories.
  - _Requirements: 2.4, 2.5, 4.1, 6.4, 6.5, 6.6_

- [x] 8. Wire the feature in and regenerate the catalog
  - Mode: sequential
  - Writes: docs/generated/catalog.md, docs/generated/catalog.json
  - Regenerate the catalog. Run the full check. (The `src/app/features.ts` line moved to task 6.)
  - _Requirements: 6.1, 6.3, 6.4_
