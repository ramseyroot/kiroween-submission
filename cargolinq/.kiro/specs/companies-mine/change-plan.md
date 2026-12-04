---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Companies, own profile

The catalog (`docs/generated/catalog.md`) was read. The companies steps `db.companies.checkOwner` and `db.companies.find` look close, but neither fits: `checkOwner` takes a checked profile and refuses some statuses, and `find` takes an id and treats a suspended company as not found. The new steps read the signed-in account's own company with its details, for the form. So every step below is `new`, and each is used by one strip, so no shared step is needed.

## Strips in this spec

- companies.mine

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| db.companies.findOwn | new | companies.mine | | Reads the company of the signed-in account, in any status | db.companies.checkOwner (checks a profile and refuses some statuses), db.companies.find (reads by id) |
| db.companies.loadOwnDetails | new | companies.mine | | Reads the vehicles and services of that company, or nothing when there is none | db.companies.loadDetails (needs a company) |
| pure.companies.presentOwn | new | companies.mine | | Builds the form values, the tag and the editable flag | pure.companies.present (builds the public view) |

No planned name is a near-duplicate of an existing step after rule R08's normalizing. R39 will confirm.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/features/companies/form.ts | 2 | Row counts: `rowsFor`, the limits, and reading `vehicleRows` and `serviceRows` |
| src/features/companies/form.test.ts | 2 | Cases for the row counts |
| src/features/companies/page.tsx | 2 | `MyCompanyPage` runs `companies.mine` and shows the tag, the form or the note |
| src/features/companies/ui/CompanyEditor.tsx | 2 | Passes the values and the flag to the form |
| src/features/companies/ui/CompanyForm/CompanyForm.tsx | 2 | Fills the form, and shows the rows from the counts |
| src/features/companies/ui/CompanyForm/CompanyForm.stories.tsx | 2 | Stories for a filled form, many rows and a company that cannot be changed |
| src/features/companies/index.ts | 3 | Removes the exports of `loadAllCompanies` and `arrangeCompanies` |
| src/features/companies/domain.ts and every other existing file of the feature | none | Not edited. The new schemas are in the new file `own.ts` |
| src/lib/**, src/ports/**, src/adapters/**, src/shared/** | none | Not edited |

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| docs/generated/catalog.md, docs/generated/catalog.json | 1 to 3 | Regenerated after each task that adds steps or strips |

## New files

- `src/features/companies/own.ts`, `own.test.ts` (task 1)
- `src/features/companies/steps/db/companies.findOwn.ts`, `companies.loadOwnDetails.ts`, `steps/pure/companies.presentOwn.ts`, each with a test (task 1)
- `src/features/companies/strips/companies.mine.strip.ts` and `companies.mine.strip.test.ts` (task 1)

## Affected strip tests

No library code changes and no existing step or strip changes its contract. No affected tests.

## Execution mode

All tasks are sequential in the main tree. The host is low on memory, so tests run one folder at a time.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree | confirmed (user, 2026-12-04) | Low memory on the host |
| CP2 | Commits | One commit per task | confirmed (user, 2026-12-04) | As in the earlier specs |
| CP3 | Schemas | New schemas in `own.ts`, so `domain.ts` is not edited | confirmed (user, 2026-12-04) | Fewer edits to existing files |
