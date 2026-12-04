---
status: active
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Search by company name

The catalog (`docs/generated/catalog.md`) was read. It lists nine `search` steps. This change adds no step: a new step for one more filter would copy `parseFilters`, `findByFilters` and the save steps line by line, and the filter must stay one rule (requirement 1.6, all set filters must match). So the steps below are `modify`, not `new`.

Rule R17 (no widening) compares the source text of each step's `input` and `output`. These steps name their schemas (`RunInputSchema`, `CheckedQuerySchema`, `FilteredSchema`, `FoundManualSchema`, `FoundAssistedSchema`), and the change only adds a field inside those schemas, so the source text of every step stays the same and no exception is needed. The contracts do widen in fact, by one optional-looking field (`name`, `null` means "any"). Every strip that uses these steps is in this spec, and each is listed below with its tests.

## Strips in this spec

- search.run, search.ai

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| pure.search.parseFilters | modify | search.run | search.run | Checks, trims and limits the new `name` value. File edited | |
| db.search.findByFilters | modify | search.run | search.run | Its input holds `name`, and `match.ts` applies it. Step file not edited | |
| db.search.saveManual | modify | search.run | search.run | The saved filters now hold `name`. Step file not edited | |
| pure.search.parseModelFilters | modify | search.ai | search.ai | Its output holds `name`, always `null`. Step file not edited | |
| db.search.findFromModel | modify | search.ai | search.ai | Its input holds `name`, and `match.ts` applies it. Step file not edited | |
| db.search.saveAssisted | modify | search.ai | search.ai | The saved filters now hold `name`, always `null`. Step file not edited | |

The other three steps (`api.search.askModel`, `db.search.countToday`, `pure.search.buildPrompt`) do not carry the filters and are not touched.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/features/search/domain.ts | 1 | `MAX_NAME`, `name` in `FiltersSchema`, `RawQuerySchema` and `NO_FILTERS` |
| src/features/search/match.ts | 1 | The name test in `matches()`, before the `no_account` early return |
| src/features/search/prompt.ts | 1 | The type only, if the compiler asks for `name: null` |
| src/features/search/steps/pure/search.parseFilters.ts | 1 | Check, trim and limit `name` |
| src/features/search/form.ts | 1 | `PageQuery`, `readQuery` and `searchUrl` carry `name` |
| src/features/search/api.ts | 1 | `RunInput` and `input()` read `name` |
| src/features/search/actions.ts | 1 | The form action reads the field `name` |
| src/features/search/page.tsx | 1, 2 | Passes `name` to the strip and the form. The Home example call passes `name: null` |
| src/features/search/ui/FilterForm/FilterForm.tsx | 2 | The "Company name" box and the chip |
| src/features/search/ui/FilterForm/FilterForm.stories.tsx | 2 | A story with a name, and with a name and other filters |
| src/features/search/ui/Home/Home.tsx | 2 | `NO_VALUES` gains `name: null` |
| src/features/search/ui/Home/Home.stories.tsx | 2 | Values gain `name: null`, if the type asks |
| src/features/search/ui/SearchResults/SearchResults.stories.tsx | 2 | Filters gain `name: null`, if the type asks |
| src/features/search/strips/search.run.strip.ts | 1 | The strip only if the type asks. The test gains the name cases |
| src/features/search/api.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/directory.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/domain.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/form.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/match.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/prompt.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/steps/pure/search.parseFilters.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/steps/pure/search.parseModelFilters.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/steps/db/search.saveManual.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/steps/db/search.saveAssisted.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/steps/db/search.findByFilters.test.ts | 1 | Name cases, or the saved filters text gains `name` |
| src/features/search/strips/search.strips.test.ts | 1 | Name cases for both strips |
| src/features/search/steps/api/search.askModel.test.ts | 1 | Name cases, or the saved filters text gains `name` |

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/features/site/page.tsx | 1 | One line of the endpoint list gains "by name" |
| tests/e2e/search.test.ts | 3 | A case for the name filter over the seeded companies |
| docs/ui-contract.md | 3 | The form's inputs and output, the address and the API line |
| docs/generated/catalog.md, docs/generated/catalog.json | 3 | Regenerated if the check asks. No step name, class or permission changes |

`src/features/companies/**` and the other features: not edited.

## New files

None, apart from this spec's own `tasks.md` and `progress.md` entries.

## Affected strip tests

The checker expects one test file per strip. The existing tests of both strips are in `search.strips.test.ts`. The name tests are in two new files, `search.run.strip.test.ts` and `search.ai.strip.test.ts`, so each strip has the file the checker expects.

- src/features/search/strips/search.strips.test.ts
- src/features/search/strips/search.run.strip.test.ts
- src/features/search/strips/search.ai.strip.test.ts
- src/features/search/api.test.ts
- tests/e2e/search.test.ts

The other features' strips use none of these steps.

## Execution mode

All tasks are sequential in the main tree. They edit existing files, and the host is low on memory.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree | confirmed (user, 2026-12-04) | Existing files, low memory |
| CP2 | Commits | One commit per task, `task(search-name/<n>): <title>` | confirmed (user, 2026-12-04) | As in the earlier specs |
| CP3 | Steps | The six steps are `modify`, not `new` | confirmed (user, 2026-12-04) | One filter rule, no copy of the steps |
| CP4 | R17 | No exception. The step source text of `input` and `output` does not change | confirmed (user, 2026-12-04) | Schemas are named, only their fields change |
| CP5 | Branch | Work on `app/brief`, never `main` | confirmed (user, 2026-12-04) | As in the earlier specs |
