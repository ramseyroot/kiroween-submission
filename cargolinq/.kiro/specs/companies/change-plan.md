---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Companies

The catalog (`docs/generated/catalog.md`) was read. It lists steps for `profile`, `accounts`, `keys`, `billing` and `usage`. None matches a company step by input, output and permissions, so none is reused or changed. Every step and strip below is `new`, and each is used by exactly one strip, so no shared step is needed.

The `search` spec will use `db.companies.loadAll` and `pure.companies.arrange`. That spec must check how a step is shared across features before it plans them. This plan exports both steps from the feature's `index.ts`, so that spec can import them from the public surface.

## Strips in this spec

- companies.list, companies.get, companies.save

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| db.companies.loadAll | new | companies.list | | Reads every company, capped at 1000 | |
| pure.companies.arrange | new | companies.list | | Drops suspended, sorts, cuts a page, builds cards | |
| db.companies.find | new | companies.get | | Reads one company by id | db.user.findProfile (reads a user) |
| db.companies.loadDetails | new | companies.get | | Reads a company's vehicles and services | |
| pure.companies.present | new | companies.get | | Builds the public view and hides details of a no-account company | |
| pure.companies.parseSave | new | companies.save | | Checks the profile form | pure.profile.parseForm (a display name form) |
| db.companies.checkOwner | new | companies.save | | Finds the account's company and refuses other owners | |
| db.companies.saveAll | new | companies.save | | Writes a company, its vehicles and services in one batch | |

No planned name is a near-duplicate of an existing step: the domains (`companies`) differ from every domain in the catalog. R39 will confirm.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/features/companies/domain.ts | 2 | Task 2 adds the list request, the loaded list and the form schemas that the steps share |
| src/features/companies/feature.ts | 5, 6 | Task 5 adds the seed hook. Task 6 adds the `api` parts |
| src/features/companies/feature.json | 6, 7 | Tasks 6 and 7 list their route stubs |
| src/features/companies/index.ts | 4, 6 | Task 4 exports the strips and the two steps. Task 6 exports the endpoints |
| src/features/companies/testing.ts | 5 | Task 5 adds the seed to the test module |
| src/lib/**, src/ports/**, src/adapters/**, src/shared/** | none | Not edited |
| src/features/profile/** and the other features | none | Not edited |

These files are created by task 1 and then edited by the tasks above. They sit inside the new feature folder.

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/app/features.ts | 6 | One import line and one entry line. Moved from task 8 to task 6: rule R44 needs the feature listed as soon as it has route stubs |
| docs/generated/catalog.md, docs/generated/catalog.json | 2 to 8 | Regenerated after each task that adds steps or strips, because rule R16 fails otherwise |

## New files

- `src/features/companies/**` (tasks 1 to 7)
- Route stubs: `src/app/api/v1/companies/route.ts`, `src/app/api/v1/companies/[id]/route.ts`, `src/app/companies/page.tsx`, `src/app/companies/[id]/page.tsx`, `src/app/company/page.tsx` (tasks 6 and 7)

## Affected strip tests

No existing strip or step changes contract, and no library code is edited. No affected tests.

## Execution mode

All tasks are sequential in the main tree. The host is low on memory, and most tasks edit files that earlier tasks created.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree | confirmed (user, 2026-12-04) | Low memory on the host |
| CP2 | Commits | One commit per task | confirmed (user, 2026-12-04) | As in the earlier specs |
| CP3 | Owner | One company per account | confirmed (user, 2026-12-04, by approving the design and plan) | The user has not yet confirmed. Requirements 4 and the design assume it |
| CP4 | Accounts | The feature uses `Principal` from `src/lib/principal.ts`, not the accounts feature | confirmed (user, 2026-12-04) | The principal type is a library type, so no feature dependency is needed |
