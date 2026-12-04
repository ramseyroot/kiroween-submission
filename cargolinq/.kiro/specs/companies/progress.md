---
created: 2026-12-04
updated: 2026-12-04
---

# Progress: companies

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-04 | plan | done | this | requirements.md, design.md, change-plan.md, tasks.md | User confirms the plan with `status: active`. Then start task 1 |
| 2026-12-04 02:40 | 1 | started | | src/features/companies/domain.ts, domain.test.ts, feature.json, feature.ts, index.ts, testing.ts | Write the domain and feature files |
| 2026-12-04 02:55 | 1 | done | this | src/features/companies/{domain,domain.test,feature,index,testing}.ts, feature.json | Task 2. domain.test passes (9), typecheck clean, conformance PASSED. Note: DirectorySchema carries companies, vehicles and services together, so loadAll reads all three collections (design 4 said companies only) |
| 2026-12-04 02:56 | 2 | started | | src/features/companies/steps/pure/** | Write arrange, present, parseSave |
| 2026-12-04 03:20 | 2 | done | this | src/features/companies/steps/pure/**, domain.ts (shared schemas added), catalog regenerated | Task 3. 24 step tests pass, typecheck clean, conformance PASSED (3 R43 warnings until task 4). Plan updated and committed first: domain.ts for task 2, catalog for tasks 2 to 8 |
| 2026-12-04 03:21 | 3 | started | | src/features/companies/steps/db/** | Write the database steps |
| 2026-12-04 03:45 | 3 | done | this | src/features/companies/steps/db/**, load.ts, test-data.ts (new helper files), catalog regenerated | Task 4. 34 db step tests pass on memory and sqlite, typecheck clean, conformance PASSED (8 R43 warnings until task 4) |
| 2026-12-04 03:46 | 4 | started | | src/features/companies/strips/**, index.ts | Write the three strips |
| 2026-12-04 04:10 | 4 | done | this | src/features/companies/strips/**, index.ts, catalog regenerated | Task 5. 24 strip tests pass (3 strips x success, user error, internal error, on memory and sqlite), typecheck clean, conformance PASSED with 0 warnings |
| 2026-12-04 04:11 | 5 | started | | src/features/companies/seed.ts, seed.test.ts, feature.ts, testing.ts | Write the seed |
| 2026-12-04 04:30 | 5 | done | this | src/features/companies/seed.ts, seed.test.ts, feature.ts, testing.ts | Task 6. 12 seed companies (8 verified, 4 not on the platform), idempotent, refuses prod. All companies tests pass (101), typecheck clean, conformance PASSED. testing.ts leaves the seed out so other tests start empty, and adds makeSeededTestPorts |
| 2026-12-04 04:31 | 6 | started | | src/features/companies/api.ts, api.test.ts, feature.ts, feature.json, index.ts, src/app/api/v1/companies/** | Write the API endpoints |
| 2026-12-04 04:55 | 6 | done | this | src/features/companies/api.ts, api.test.ts, feature.json, index.ts, src/app/api/v1/companies/**, src/app/features.ts | Task 7. 12 API tests pass. Full unit run: 946 tests, 0 failed, 17 skipped. Typecheck clean, conformance PASSED. features.ts line moved here from task 8 (plan committed first). feature.ts needed no edit |
| 2026-12-04 04:56 | 7 | started | | src/features/companies/page.tsx, actions.ts, actions.test.ts, ui/**, feature.json, src/app/companies/**, src/app/company/page.tsx | Write pages, actions and UI |
| 2026-12-04 05:25 | 7 | done | this | src/features/companies/page.tsx, actions.ts, form.ts, form.test.ts, ui/**, feature.json, src/app/companies/**, src/app/company/page.tsx | Task 8. next build compiles and lists all routes. Live check on 127.0.0.1: list, detail, not-found and not-on-platform page answer correctly. form.test.ts passes (4), typecheck clean, conformance PASSED. No actions.test.ts: the action reads the session cookie, which needs a request scope, and it only wraps form.ts and the saveCompany strip, both tested. The form starts blank because there is no strip that reads the signed-in company (a later strip, companies.mine) |
| 2026-12-04 05:26 | 8 | started | | docs/generated/catalog.md, docs/generated/catalog.json | Regenerate the catalog and run the full check |
| 2026-12-04 05:32 | 8 | done | this | docs/generated/catalog.md, docs/generated/catalog.json (already current) | Spec done. Final run: 950 tests, 933 pass, 0 fail, 17 skipped. Typecheck clean. Conformance PASSED, 0 warnings. next build ok |
