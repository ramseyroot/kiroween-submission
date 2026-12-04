---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Search

The catalog (`docs/generated/catalog.md`) was read. It lists steps for `profile`, `accounts`, `keys`, `billing`, `usage` and `companies`. None matches a search step by input, output and permissions. The companies steps load and sort the directory, but a feature may not import another feature (rule R42), and their schemas drop the filters this feature must carry. So every step below is `new`.

No step is used by two strips. Each strip has its own thin steps that call the same plain functions in `directory.ts`, `match.ts` and `prompt.ts`, so rule R38 (shared steps) does not apply.

## Strips in this spec

- search.run, search.ai

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| pure.search.parseFilters | new | search.run | | Checks the query values into filters | pure.companies.parseSave (a profile form) |
| db.search.findByFilters | new | search.run | | Reads the directory and applies the filters | db.companies.loadAll (loads all, no filters) |
| db.search.saveManual | new | search.run | | Saves the search row for a signed-in shipper | |
| db.search.countToday | new | search.ai | | Counts the account's AI searches in the last 24 hours | |
| pure.search.buildPrompt | new | search.ai | | Builds the fixed prompt, with the typed text as data | |
| api.search.askModel | new | search.ai | | Calls the model through the `llm` port, and never fails | |
| pure.search.parseModelFilters | new | search.ai | | Turns the model text into checked filters | |
| db.search.findFromModel | new | search.ai | | Reads the directory and applies the model's filters | |
| db.search.saveAssisted | new | search.ai | | Saves the search row with the token counts | |

No planned name equals another planned name or an existing step after rule R08's normalizing. R39 will confirm.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/features/search/feature.ts | 6 | Adds `llmDemoRules` |
| src/features/search/feature.json | 6, 7 | Tasks 6 and 7 list their route stubs |
| src/features/search/index.ts | 5, 6 | Task 5 exports the strips. Task 6 exports the endpoints |
| src/features/search/testing.ts | 4 | Task 4 adds the helpers the db steps tests need |
| src/features/search/steps/pure/search.buildPrompt.ts | 3 | Adds the `sensitive` flag, so the typed text is never logged (requirement 3.5) |
| src/features/search/steps/pure/search.parseModelFilters.ts | 3 | Adds the `sensitive` flag, so the model answer is never logged (requirement 3.5) |
| src/lib/feature.ts | 6 | A new optional field `llmDemoRules` on `FeatureModule` |
| src/features/companies/** and the other features | none | Not edited |

The first four files are created by task 1 and edited by the tasks above. They sit inside the new feature folder.

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/config/registry.ts | 6 | `Settings` gets `llmRules`, and `canned` is built with them |
| src/config/compose.ts, src/config/compose.test.ts | 6 | A `llmRules` option, passed on to the settings |
| src/app/runtime.ts, src/app/runtime.test.ts | 6 | `createRuntime` collects `llmDemoRules` from the feature list |
| src/app/features.ts | 6 | One import line and one entry line |
| docs/generated/catalog.md, docs/generated/catalog.json | 2 to 8 | Regenerated after each task that adds steps or strips |

## New files

- `src/features/search/**` (tasks 1 to 7)
- `tests/e2e/search.test.ts` (task 6)
- Route stubs: `src/app/api/v1/search/route.ts`, `src/app/api/v1/search/ai/route.ts`, `src/app/search/page.tsx` (tasks 6 and 7)

## Affected strip tests

Task 6 edits `src/lib/feature.ts`, which every feature uses, so the example strips' tests run as affected tests:

- src/features/profile/strips/profile.save.strip.test.ts
- src/features/profile/strips/profile.view.strip.test.ts

## Execution mode

All tasks are sequential in the main tree. The host is low on memory, and most tasks edit files that earlier tasks created.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree | confirmed (user, 2026-12-04) | Low memory on the host |
| CP2 | Commits | One commit per task | confirmed (user, 2026-12-04) | As in the earlier specs |
| CP3 | Companies data | The feature reads the three companies collections by name and imports nothing from the companies feature | confirmed (user, 2026-12-04) | Rule R42 |
| CP4 | Demo rules | `llmDemoRules` on the feature module, passed through `compose` to the `canned` adapter | confirmed (user, 2026-12-04) | The registry is the only place that imports adapters |
| CP5 | Cap | 20 AI searches per account per 24 hours | confirmed (user, 2026-12-04) | Approved with the requirements |
