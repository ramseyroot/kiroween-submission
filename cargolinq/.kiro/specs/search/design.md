---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Search

Follows `requirements.md`. Becomes approved when you commit it. It needs the `companies` and `llm-port` specs.

## 1. Facts from the code that shape the design

- Steps never get the rate limiter. Only the API pipeline does. So the daily AI cap is counted from the shipper's saved searches (requirement 3.1 changed).
- The `usage` feature counts requests, not tokens. So token counts are saved in the search row (requirement 3.4 changed).
- Only a step that names `llm` in `uses` can call the model. One step does.
- A feature may not import another feature (rule R42, feature isolation). So this feature cannot use the companies steps, strips or types. It reads the three companies collections by name and keeps its own small readers. A test in `tests/e2e/` checks that the shared constants match the companies feature.
- A step used by two strips of one spec must be a shared step in `src/shared/` (rule R38). To keep the steps inside the feature, each strip has its own thin steps. Both call the same plain functions in `directory.ts`, `match.ts` and `prompt.ts`.
- A step passes everything the next step needs in its output, because a step's input schema drops fields it does not name.
- A schema file may hold schemas; a step file may export only steps (R09). Schemas and constants live in `domain.ts`.
- A model failure never fails the strip. The steps turn it into a notice, so no error routing is needed.

## 2. Layout

```
src/features/search/
  feature.json  feature.ts  index.ts  testing.ts
  domain.ts          filter schema, searches collection, limits, result schema
  directory.ts       reads the companies collections into a small directory
  match.ts           applies the filters, orders, cuts a page, builds cards
  prompt.ts          the fixed instruction text and its builder
  steps/pure/        search.parseFilters  search.buildPrompt  search.parseModelFilters
  steps/api/         search.askModel
  steps/db/          search.countToday  search.findByFilters  search.findFromModel  search.saveManual  search.saveAssisted
  strips/            search.run  search.ai
  api.ts             the two endpoints, built on createApiHandler
  actions.ts         the Server Actions for the form and the text box
  form.ts            reads the form into filters
  page.tsx           the search page
  ui/                FilterForm, AiBox, FilterChips, SearchResults (with stories)
```

## 3. Data

| Collection | Fields |
|---|---|
| `searches` | accountId (indexed), kind (`manual` or `ai`), filters (JSON text), inputTokens, outputTokens, createdAt |

- The typed text is never saved. Only the filters the model returned are.
- `domain.ts` holds `FiltersSchema`: `cargo` (one of the four types), `vehicle` (a vehicle type), `minKg` (integer above zero), `region` (one of the 16). All fields are optional.
- Limits: typed text at most 300 characters, `maxOutputTokens` 200, `timeoutMs` 8000, 20 AI searches per account per 24 hours.

## 4. Steps

| Step | Class | Input to output | Errors |
|---|---|---|---|
| `pure.search.parseFilters` | pure | query values and the account id to checked filters | `validation` |
| `db.search.findByFilters` | db | filters to a page of cards and a total. Reads companies, vehicles, services | `network`, `unexpected` |
| `db.search.saveManual` | db | the page, filters and account id to the same page, after saving the search row | `network`, `unexpected` |
| `db.search.countToday` | db | account id and text to the same, plus a flag if the cap is reached | `network`, `unexpected` |
| `pure.search.buildPrompt` | pure | text to `{ system, prompt }`, and a notice if the text is not usable | `validation` |
| `api.search.askModel` | api | `{ system, prompt }` to model text and token counts. Never fails. Uses `llm` | none |
| `pure.search.parseModelFilters` | pure | model text to filters. Drops values not allowed. A bad shape gives empty filters and a notice | none |
| `db.search.findFromModel` | db | filters, notice, tokens to a page of cards, with the notice and the tokens passed on | `network`, `unexpected` |
| `db.search.saveAssisted` | db | the page, filters, tokens and account id to the same page, after saving the search row | `network`, `unexpected` |

- Both find steps call `findCompanies` in `match.ts`. Both record steps call `saveSearch` in `directory.ts`.
- `match.ts` builds cards with the same fields as the companies cards, and the same order: verified first, then by name, 20 per page.
- A `no_account` company matches any filter and carries `details: "unknown"`.
- Cargo, vehicle and region match exactly. `minKg` matches a vehicle with at least that capacity.
- `askModel` returns `{ text: null }` when the call was skipped (the cap is reached, or the text is not usable) or when the model failed. It sets a notice in the second case.
- A visitor has no account id. `saveManual` saves nothing for a visitor. `search.ai` needs an account id.

## 5. Strips

| Strip | Steps in order | End states |
|---|---|---|
| `search.run` | `parseFilters`, `findByFilters`, `saveManual` | success: a page. user error: a bad filter. internal: database failure |
| `search.ai` | `countToday`, `buildPrompt`, `askModel`, `parseModelFilters`, `findFromModel`, `saveAssisted` | success: a page, the chosen filters and a notice if any. user error: empty or too long text. internal: database failure |

- In `search.ai`, a reached cap, a model failure or a bad model answer does not fail the strip. It returns the full list and a notice: "Daily AI limit reached", or "AI is off, use the filters".
- A failed `record` step is a database failure and fails the strip, as in the other features. The search itself reads first, so nothing is half done.
- The result has one shape for both strips: `{ items, nextCursor, total, filters, notice }`.

## 6. Prompt rules

- The system text lists the cargo types, vehicle types, regions, and the exact JSON shape. It tells the model to return only that JSON.
- The typed text goes in the user message only, with newlines removed. It is never added to the system text.
- The model's output is trusted only after `parseModelFilters` checks it. The model is never asked to name or rank companies.
- Only the typed text is sent. No account data is sent.
- The prompt and the reply are never logged. The port logs only the model, token counts and duration.

## 7. API and pages

- `GET /api/v1/search?cargo=&vehicle=&minKg=&region=&cursor=`: public, rate limited by the pipeline.
- `POST /api/v1/search/ai` with `{ text }`: needs a signed-in account. It is also rate limited per IP by the pipeline.
- Page `/search`: the filter form, one text box, and the result list. The list reuses the company card.
- After an AI search, the page shows the chosen filters as chips the shipper can change, then searches by hand.
- Phone first: one column, the text box on top, filters under it in a collapsible block.
- Route stubs go in `feature.json`.

## 8. Demo and tests

- `testing.ts` exports canned rules for three phrases: "tyres to Kumasi", "medicine to Tamale", "frozen food in Accra". Each returns a filter JSON.
- In `local` and `dev`, the app reads those rules from `testing.ts`, so the AI box works with no key. `prod` uses the real model.
- Tests cover: the typed text with injection wording, a model reply with extra text around the JSON, a reply with unknown values, the 21st AI search in a day, a model timeout, a visitor with no sign-in, and matching with exact and minimum values.
- Each strip has a test for success, a user error and an internal error, on the memory and the sqlite database.
- Prompt-injection tests assert on the filters only, since the canned adapter ignores instructions. One test builds the prompt and checks that the typed text appears only in the user message.

## 9. Skeleton wiring

- `src/app/features.ts` gets one line for `searchFeature`.
- The demo phrases reach the `canned` adapter like this: a feature module may carry `llmDemoRules` (a new optional field in `src/lib/feature.ts`). `createRuntime` collects them from the feature list and passes them to `compose` as `llmRules`. `src/config/registry.ts` builds the `canned` adapter with them. Only the `canned` adapter is affected, so `prod` never sees them.
- These four existing files are listed in the change plan: `src/lib/feature.ts`, `src/config/registry.ts`, `src/config/compose.ts`, `src/app/runtime.ts`.
- The feature needs the companies collections to exist. It reads them by name and imports nothing from the companies feature. When `companies` is off, search returns an internal error, and the page says so.
- When `search` is switched off, the companies list still works.
