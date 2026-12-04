---
created: 2026-12-04
updated: 2026-12-04
---

# Progress: search-name

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-04 | plan | done | this | requirements.md | User reviews the requirements. Then write design.md |
| 2026-12-04 | design | done | this | requirements.md (decisions 9, 10 confirmed; 5.1 changed for site/page.tsx), design.md | User reviews the design. Then write change-plan.md |
| 2026-12-04 | change-plan | done | this | change-plan.md (status draft) | User reviews the plan and commits it with status active. Then write tasks.md |
| 2026-12-04 | tasks | done | this | tasks.md, change-plan.md (status active, task numbers matched to tasks.md) | Start task 1 |
| 2026-12-04 13:47 | 1 | started | | src/features/search/** (domain, match, parseFilters, form, api, actions, page, tests), src/features/site/page.tsx | Write the name filter in the feature code |
| 2026-12-04 13:59 | 1 | done | this | src/features/search/{domain,match,prompt,form,api,page}.ts(x), steps/pure/search.parseFilters.ts, src/features/site/page.tsx, tests | Task 2. 162 search tests and 7 e2e tests pass, typecheck clean, conformance PASSED. actions.ts needed no edit (the form sends a GET). The plan was amended twice to list each test file and the strip test names the checker expects |
| 2026-12-04 13:59 | 2 | started | | src/features/search/ui/**, page.tsx | Write the name box |
| 2026-12-04 14:01 | 2 | done | this | src/features/search/ui/FilterForm/FilterForm.tsx and its stories, ui/Home/Home.tsx, page.tsx | Task 3. Typecheck clean, conformance PASSED. Checked on a local server: /search shows 12 companies, ?name=tyre shows 1 and the summary line reads "Name: tyre". The summary line is the filter chip row (there is no separate chip row). Not checked by eye on a phone or in dark mode: the box reuses the existing control class, so it takes the theme colours and sizes. Home.stories and SearchResults.stories needed no edit |
| 2026-12-04 14:01 | 3 | started | | docs/ui-contract.md, tests/e2e/search.test.ts | UI contract and e2e |
| 2026-12-04 14:25 | 3 | done | this | docs/ui-contract.md, tests/e2e/search.test.ts, two new per-strip test files | Done. pnpm check passes: conformance, typecheck, 111 tests, affected strip tests. The name tests of the strips moved to search.run.strip.test.ts and search.ai.strip.test.ts, as the checker expects |
