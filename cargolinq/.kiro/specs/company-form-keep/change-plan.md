---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Company form keeps what was sent

I read the catalog (`docs/generated/catalog.md`). No step or strip is added or changed.

## Strips in this spec

None. The form keeps using `companies.save` through `saveCompanyAction`, unchanged.

## Steps

None.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/companies/ui/CompanyEditor.tsx | 1 | Keep the sent values and mount the form again with them |

## New files

None outside this spec folder.

## Affected strip tests

None. No step or strip changes.

## Execution mode

One sequential task in the main tree.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Plan status | Activated by the agent | confirmed (user, 2026-12-04: "Make the fix") | The user asked for this fix after the frontend spec reported it |
