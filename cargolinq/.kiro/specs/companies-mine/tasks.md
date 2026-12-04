---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Companies, own profile

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(companies-mine/<id>): <title>`. Run the conformance check and the tests of the companies feature before each commit. Memory is low, so run the tests of one folder at a time and run the full suite only in task 3.

- [x] 1. The strip that reads the own company
  - Mode: sequential
  - Writes: src/features/companies/own.ts, src/features/companies/own.test.ts, src/features/companies/steps/db/companies.findOwn.ts, src/features/companies/steps/db/companies.findOwn.test.ts, src/features/companies/steps/db/companies.loadOwnDetails.ts, src/features/companies/steps/db/companies.loadOwnDetails.test.ts, src/features/companies/steps/pure/companies.presentOwn.ts, src/features/companies/steps/pure/companies.presentOwn.test.ts, src/features/companies/strips/companies.mine.strip.ts, src/features/companies/strips/companies.mine.strip.test.ts, docs/generated/catalog.md, docs/generated/catalog.json
  - The three steps, the strip, the view schema, and the round trip test through `companies.save`.
  - _Requirements: 1.1 to 1.8, 5.1, 5.2_

- [x] 2. Prefilled form and rows for everything saved
  - Mode: sequential
  - Writes: src/features/companies/form.ts, src/features/companies/form.test.ts, src/features/companies/page.tsx, src/features/companies/ui/CompanyEditor.tsx, src/features/companies/ui/CompanyForm/CompanyForm.tsx, src/features/companies/ui/CompanyForm/CompanyForm.stories.tsx
  - `rowsFor` and the row counts in the form, the filled form, the status tag, the note for a company that cannot be changed, and the stories.
  - _Requirements: 2.1 to 2.6, 3.1 to 3.5_

- [x] 3. Remove the unused exports and run the full check
  - Mode: sequential
  - Writes: src/features/companies/index.ts, docs/generated/catalog.md, docs/generated/catalog.json
  - Remove the two exports, search the repository for any other use, regenerate the catalog, and run conformance, typecheck and the full tests.
  - _Requirements: 4.1 to 4.3, 5.3_
