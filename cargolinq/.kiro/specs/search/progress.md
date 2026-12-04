---
created: 2026-12-04
updated: 2026-12-04
---

# Progress: search

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-04 | plan | done | this | requirements.md, design.md, change-plan.md, tasks.md | User approves activating the plan. Then start task 1 |
| 2026-12-04 07:40 | 1 | started | | src/features/search/domain.ts, directory.ts, match.ts, prompt.ts, tests, feature files | Write the domain and plain functions |
| 2026-12-04 08:05 | 1 | done | this | src/features/search/{domain,directory,match,prompt,feature,index,testing,test-data}.ts, tests, feature.json | Task 2. 30 tests pass, typecheck clean, conformance PASSED. testing.ts holds a copy of the three companies collections (rule R42). test-data.ts is a new helper file |
| 2026-12-04 08:06 | 2 | started | | src/features/search/steps/pure/** | Write parseFilters, buildPrompt, parseModelFilters |
| 2026-12-04 08:25 | 2 | done | this | src/features/search/steps/pure/**, carriers.ts (new file), catalog regenerated | Task 3. 23 step tests pass, typecheck clean, conformance PASSED (3 R43 warnings until task 5) |
| 2026-12-04 08:26 | 3 | started | | src/features/search/steps/api/search.askModel.ts, test | Write the model step |
| 2026-12-04 08:45 | 3 | done | this | src/features/search/steps/api/**, buildPrompt and parseModelFilters (sensitive flag), catalog | Task 4. 34 step tests pass, typecheck clean, conformance PASSED (4 R43 warnings until task 5). Plan updated and committed first for the two sensitive edits |
| 2026-12-04 08:46 | 4 | started | | src/features/search/steps/db/** | Write the database steps |
| 2026-12-04 09:10 | 4 | done | this | src/features/search/steps/db/**, found.ts (new file), catalog | Task 5. 36 db step tests pass on memory and sqlite, typecheck clean, conformance PASSED (9 R43 warnings until task 5). testing.ts needed no edit. A saved AI search with no model answer still counts as a row, so the daily cap counts every AI attempt |
| 2026-12-04 09:11 | 5 | started | | src/features/search/strips/**, index.ts | Write the two strips |
| 2026-12-04 09:40 | 5 | done | this | src/features/search/strips/**, index.ts, catalog | Task 6. 28 strip tests pass (2 strips x success, user error, internal error, cap on the 21st, model failure, bad answer, injection, no text saved or logged), typecheck clean, conformance PASSED with 0 warnings |
| 2026-12-04 09:41 | 6 | started | | api.ts, api.test.ts, feature.ts, feature.json, index.ts, src/lib/feature.ts, src/config/registry.ts, compose.ts, compose.test.ts, src/app/runtime.ts, runtime.test.ts, features.ts, route stubs, tests/e2e/search.test.ts | API, demo rules and wiring |
| 2026-12-04 10:20 | 6 | done | this | src/features/search/api.ts, api.test.ts, feature.ts, feature.json, index.ts, src/lib/feature.ts, src/config/registry.ts, compose.ts, compose.test.ts, src/app/runtime.ts, runtime.test.ts, features.ts, route stubs, tests/e2e/search.test.ts | Task 7. 15 api tests, 7 e2e tests, runtime and compose tests (27) pass. Affected tests (profile strips, lib, tests/lib) pass (152). Typecheck clean, conformance PASSED, 0 warnings. GET /api/v1/search is public and saves nothing (the pipeline gives a public endpoint no account), the page saves for signed-in shippers |
| 2026-12-04 10:21 | 7 | started | | page.tsx, actions.ts, form.ts, form.test.ts, ui/**, feature.json, src/app/search/page.tsx | Pages, actions and UI |
| 2026-12-04 10:55 | 7 | done | this | src/features/search/page.tsx, actions.ts, form.ts, form.test.ts, ui/**, feature.json, src/app/search/page.tsx | Task 8. form.test passes (5), typecheck clean, conformance PASSED, next build lists /search and both API routes. Live check on 127.0.0.1: the page shows the filters from the address chosen, the AI banner, the notice and the results (verified first, then No account); bad filter gives 400; AI without sign-in gives 401. The AI box redirects to the manual search with the model filters, so the list is the same one a manual search shows. No actions.test.ts: the action reads the session cookie, which needs a request scope |
| 2026-12-04 10:56 | 8 | started | | docs/generated/catalog.md, docs/generated/catalog.json | Full check |
| 2026-12-04 11:10 | 8 | done | this | docs/generated/catalog.md, docs/generated/catalog.json (already current) | Spec done. Final run: 1107 tests, 1090 pass, 0 fail, 17 skipped. Typecheck clean. Conformance PASSED, 0 warnings. next build ok |
