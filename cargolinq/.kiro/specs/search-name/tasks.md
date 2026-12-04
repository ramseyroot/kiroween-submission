---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Search by company name

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(search-name/<id>): <title>`. Run the typecheck, the conformance check and the task's tests before each commit. Work on `app/brief`, never `main`.

Task 1 holds every code change that the new `name` field forces on the type checker (the schemas, the address, the API and the page's call to the strip), so the tree stays green after each task. The screen comes in task 2.

If time runs short before the contest deadline, do tasks 1 and 2 and cut nothing else: the filter has no smaller useful part.

- [x] 1. The name filter in the feature code
  - Mode: sequential
  - Writes: src/features/search/domain.ts, src/features/search/domain.test.ts, src/features/search/match.ts, src/features/search/match.test.ts, src/features/search/prompt.ts, src/features/search/prompt.test.ts, src/features/search/steps/pure/search.parseFilters.ts, src/features/search/steps/pure/search.parseFilters.test.ts, src/features/search/steps/pure/search.parseModelFilters.test.ts, src/features/search/steps/db/search.findByFilters.test.ts, src/features/search/steps/db/search.saveManual.test.ts, src/features/search/steps/db/search.saveAssisted.test.ts, src/features/search/steps/api/search.askModel.test.ts, src/features/search/strips/search.run.strip.ts, src/features/search/strips/search.strips.test.ts, src/features/search/form.ts, src/features/search/form.test.ts, src/features/search/actions.ts, src/features/search/api.ts, src/features/search/api.test.ts, src/features/search/page.tsx, src/features/site/page.tsx
  - `MAX_NAME` (100) and `name` in `FiltersSchema`, `RawQuerySchema` and `NO_FILTERS`. The name test in `matches()` runs before the `no_account` early return. `parseFilters` trims the name, treats blank as `null`, and refuses more than 100 characters with a `validation` error that names `name`. `form.ts` reads and writes `name` in the address, `api.ts` reads it from the query, `actions.ts` reads the form field, and `page.tsx` passes it to `runSearch` (the Home example call passes `null`). The docs line in `site/page.tsx` says "by name". `prompt.ts` and `strip` files only change if the type checker asks. The screen is not changed here.
  - Tests: a partial name; other letter case; a name that matches nothing; a `no_account` company matched and not matched by name; a name with another filter; a `suspended` company hidden; blank is `null`; spaces trimmed; 100 characters pass; 101 fail and the message names `name` without the typed text; a model reply with a `name` gives `name: null`; the prompt-injection test stays green; `readQuery` and `searchUrl` carry and trim `name`; `GET /api/v1/search?name=` returns the matching companies and `filters.name`; `search.run` saves the name; `search.ai` saves `name: null`.
  - _Requirements: 1.1 to 1.9, 2.2 to 2.4, 3.1, 3.2, 4.1 to 4.3, 5.1, 5.3, 5.4_

- [x] 2. The name box on the search screen
  - Mode: sequential
  - Writes: src/features/search/ui/FilterForm/FilterForm.tsx, src/features/search/ui/FilterForm/FilterForm.stories.tsx, src/features/search/ui/Home/Home.tsx, src/features/search/ui/Home/Home.stories.tsx, src/features/search/ui/SearchResults/SearchResults.stories.tsx, src/features/search/page.tsx
  - `FilterValues` gains `name`. A "Company name" text input (`type="search"`, 100 characters at most, no autocomplete) first in the form, full width, using the existing `control` class. The chip row shows `Name: <text>`, `hasFilters` counts it, and clearing it rebuilds the address without it. `Home.tsx` and the stories pass `name: null` where the type asks. `page.tsx` passes `q.name` to the form. Stories: a name set, and a name with other filters. Check the screen on a phone-width view and in light and dark themes.
  - _Requirements: 2.1, 2.5 to 2.7, 3.3, 5.5_

- [x] 3. UI contract, end-to-end test and final check
  - Mode: sequential
  - Writes: docs/ui-contract.md, tests/e2e/search.test.ts, docs/generated/catalog.md, docs/generated/catalog.json
  - `docs/ui-contract.md`: the form's inputs and output, the address parameter and the API line carry `name`. `tests/e2e/search.test.ts` gains a case over the seeded companies: a partial name, in other letter case, finds the company, and a name with a filter narrows the list. Regenerate the catalog if the check asks. Run `pnpm check` and fix every item it lists.
  - _Requirements: 2.3, 5.1, 5.2, 5.6_
