---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Search

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(search/<id>): <title>`. Run the conformance check and the task's tests before each commit.

If time runs short before the contest deadline, cut in this order: the AI box UI (task 7, part), the AI endpoint. Do not cut the manual search, the page or the demo rules.

- [x] 1. Domain, plain functions and the feature files
  - Mode: sequential
  - Writes: src/features/search/domain.ts, src/features/search/domain.test.ts, src/features/search/directory.ts, src/features/search/directory.test.ts, src/features/search/match.ts, src/features/search/match.test.ts, src/features/search/prompt.ts, src/features/search/prompt.test.ts, src/features/search/feature.json, src/features/search/feature.ts, src/features/search/index.ts, src/features/search/testing.ts
  - Filters schema, the `searches` collection, limits. `directory.ts` reads the companies collections and saves a search row. `match.ts` applies filters, orders, cuts a page and builds cards. `prompt.ts` builds the fixed prompt. The feature module with no strips yet.
  - _Requirements: 1.2 to 1.6, 2.3, 2.5, 2.6, 4.1 to 4.3, 6.1_

- [x] 2. Pure steps: parseFilters, buildPrompt and parseModelFilters
  - Mode: sequential
  - Writes: src/features/search/steps/pure/search.parseFilters.ts, src/features/search/steps/pure/search.parseFilters.test.ts, src/features/search/steps/pure/search.buildPrompt.ts, src/features/search/steps/pure/search.buildPrompt.test.ts, src/features/search/steps/pure/search.parseModelFilters.ts, src/features/search/steps/pure/search.parseModelFilters.test.ts
  - Query checks, the prompt with the typed text as data, model text with extra words, unknown values and bad shapes, injection wording.
  - _Requirements: 1.1, 1.7, 2.1, 2.3, 2.5, 2.6, 5.5_

- [x] 3. The model step
  - Mode: sequential
  - Writes: src/features/search/steps/api/search.askModel.ts, src/features/search/steps/api/search.askModel.test.ts
  - Calls `llm.complete` with 200 tokens and 8 seconds. A skipped call, a failure or a timeout gives no text and a notice, never an error.
  - _Requirements: 2.2, 2.4, 2.8, 3.5_

- [x] 4. Database steps
  - Mode: sequential
  - Writes: src/features/search/steps/db/search.countToday.ts, src/features/search/steps/db/search.countToday.test.ts, src/features/search/steps/db/search.findByFilters.ts, src/features/search/steps/db/search.findByFilters.test.ts, src/features/search/steps/db/search.findFromModel.ts, src/features/search/steps/db/search.findFromModel.test.ts, src/features/search/steps/db/search.saveManual.ts, src/features/search/steps/db/search.saveManual.test.ts, src/features/search/steps/db/search.saveAssisted.ts, src/features/search/steps/db/search.saveAssisted.test.ts, src/features/search/testing.ts
  - Each step on the memory and the sqlite database. The cap at 20 and the 24 hour window, matching, a visitor saves nothing, tokens are saved.
  - _Requirements: 1.2 to 1.6, 3.1, 3.3, 3.4, 4.1 to 4.3_

- [x] 5. The two strips
  - Mode: sequential
  - Writes: src/features/search/strips/search.run.strip.ts, src/features/search/strips/search.ai.strip.ts, src/features/search/strips/search.strips.test.ts, src/features/search/index.ts
  - Success, user error and internal error for each strip, on both databases. The 21st AI search, a model timeout, a bad model reply, a prompt-injection text. `index.ts` exports the strips.
  - _Requirements: 1.1 to 1.7, 2.1 to 2.8, 3.1 to 3.5, 5.4, 5.5_

- [x] 6. API, demo rules and wiring
  - Mode: sequential
  - Writes: src/features/search/api.ts, src/features/search/api.test.ts, src/features/search/feature.ts, src/features/search/feature.json, src/features/search/index.ts, src/lib/feature.ts, src/config/registry.ts, src/config/compose.ts, src/config/compose.test.ts, src/app/runtime.ts, src/app/runtime.test.ts, src/app/features.ts, src/app/api/v1/search/route.ts, src/app/api/v1/search/ai/route.ts, tests/e2e/search.test.ts
  - `GET /api/v1/search` (public) and `POST /api/v1/search/ai` (signed in). `llmDemoRules` on the feature module, passed through `createRuntime` and `compose` to the `canned` adapter. An end-to-end test over the seeded companies, including a check that the constants match the companies feature.
  - _Requirements: 1.8, 2.1, 3.2, 5.1 to 5.3, 6.1, 6.3_

- [x] 7. Pages, actions and UI with stories
  - Mode: sequential
  - Writes: src/features/search/page.tsx, src/features/search/actions.ts, src/features/search/form.ts, src/features/search/form.test.ts, src/features/search/ui/**, src/features/search/feature.json, src/app/search/page.tsx
  - The search page: a filter form, one text box, filter chips after an AI search, the result list. Phone first, with Storybook stories.
  - _Requirements: 2.7, 3.2, 6.2_

- [x] 8. Regenerate the catalog and run the full check
  - Mode: sequential
  - Writes: docs/generated/catalog.md, docs/generated/catalog.json
  - Regenerate the catalog. Run the full check.
  - _Requirements: 6.1, 6.3_
