---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Search

## Introduction

This spec adds the `search` feature: a filter search over the companies, and an AI step that turns a shipper's words into those same filters. It follows `docs/plan/04-features.md` (release 1) and needs the `companies` spec and the `llm-port` spec.

The AI step is not a chat. It turns the text into filters and shows the result in the same list as a manual search.

### Terms

- **Filters**: cargo type, vehicle type, minimum capacity in kg, and region served.
- **Manual search**: the shipper sets the filters in a form.
- **AI search**: the shipper types a line of text, and the model returns the filters.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: Manual search

**User Story:** As a shipper, I want to filter the companies, so that I see only those that fit my cargo.

#### Acceptance Criteria

1. `search.run` SHALL take the four filters, each optional, and a page cursor.
2. An empty filter SHALL match every company.
3. Matching on cargo type, vehicle type and region SHALL be exact. Minimum capacity SHALL match a vehicle with at least that capacity **(proposed)**.
4. A `no_account` company SHALL match any filter and SHALL show "details unknown" **(proposed)**.
5. THE result SHALL use the same item shape and order as `companies.list`: verified first, then by name, 20 per page, with a total count.
6. A `suspended` company SHALL NOT appear.
7. A bad filter value SHALL return a `validation` error that names the field.
8. Search SHALL be readable without signing in.

### Requirement 2: AI search

**User Story:** As a new shipper, I want to describe my cargo in my own words, so that I do not have to know the filter names.

#### Acceptance Criteria

1. `search.ai` SHALL take one line of text of at most 300 characters **(proposed)**.
2. THE strip SHALL ask the `Llm` port for filters only, and SHALL then run the same search as `search.run`.
3. THE model's text SHALL be parsed as JSON and checked by the same schema as the manual filters. A value outside the allowed list SHALL be dropped, and a bad shape SHALL count as a failure.
4. WHEN the model fails or returns a bad answer, THE strip SHALL return the full list with a notice: "AI is off, use the filters". It SHALL NOT return an error page.
5. THE prompt SHALL be fixed text that lists the allowed values. The shipper's text SHALL be passed as data and SHALL NOT change the instructions.
6. THE model SHALL NOT be asked to name or rank companies. It returns filters only.
7. THE result SHALL show which filters the AI chose, so the shipper can change them and search again by hand.
8. THE strip SHALL use `maxOutputTokens` of 200 and `timeoutMs` of 8000 **(proposed)**.

### Requirement 3: Limits

**User Story:** As the owner, I want a cap on model use, so that a bill cannot run away.

#### Acceptance Criteria

1. A signed-in shipper SHALL have 20 AI searches per 24 hours **(proposed)**, counted from their saved searches. The API pipeline also limits calls per IP. (Changed 2026-12-04: steps never get the limiter.)
2. A visitor who is not signed in SHALL get the manual search only, and a prompt to sign in for AI search.
3. WHEN the cap is reached, THE strip SHALL return the manual search with the notice "Daily AI limit reached" and SHALL NOT call the model.
4. Each AI call SHALL be recorded in the saved search, with the token counts from the reply. (Changed 2026-12-04: the usage feature counts requests, not tokens.)
5. THE model's prompt and reply SHALL NOT be logged.

### Requirement 4: Saved searches

**User Story:** As a shipper, I want my searches kept, so that I can come back to them later.

#### Acceptance Criteria

1. Each search by a signed-in shipper SHALL be saved with its filters, its kind (`manual` or `ai`), and the time.
2. AI search text SHALL be saved only as the filters the model returned, not as the typed text.
3. A shipper SHALL see only their own searches.
4. There is no history page in release 1.

### Requirement 5: Demo and tests

**User Story:** As a developer, I want the AI search to work offline, so that tests and local runs need no key.

#### Acceptance Criteria

1. In `local`, `dev` and tests, `search.ai` SHALL use the `canned` adapter with rules for three demo phrases, such as "tyres to Kumasi" **(proposed)**.
2. THE rules SHALL be carried by the feature module as `llmDemoRules`, and the runtime SHALL pass them to the `canned` adapter in `local` and `dev`. They SHALL NOT live in the port. (Changed 2026-12-04: the design shows how.)
3. In `prod`, `search.ai` SHALL use the real model.
4. Every strip SHALL have a test for success, a user error and an internal error.
5. THE tests SHALL cover a prompt-injection attempt in the typed text: the result SHALL still be filters only.

### Requirement 6: Skeleton rules

**User Story:** As a maintainer, I want the feature to follow the skeleton, so that it passes the checks.

#### Acceptance Criteria

1. THE feature SHALL live in `src/features/search/`, with a `feature.json`, a public `index.ts`, and a `testing.ts`.
2. THE UI SHALL work on a phone first and SHALL only show what the API returns.
3. THE feature SHALL be switchable off through `feature.json`. WHEN it is off, THE companies list SHALL still work.

### Out of scope

Chat, history pages, ranking by price or distance, maps, and company names in the model's reply.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | Four filters, exact matching, capacity is a minimum | confirmed |
| 2 | No-account companies match any filter, tagged "details unknown" | confirmed |
| 3 | The model returns filters only, checked by the same schema | confirmed |
| 4 | Model failure falls back to the full list with a notice | confirmed |
| 5 | 20 AI searches per signed-in shipper per 24 hours, counted from saved searches | confirmed |
| 7 | Token counts are saved in the search row, not in usage | confirmed |
| 6 | Demo uses `canned` rules in `local`, `dev` and tests. `prod` uses the real model | confirmed |
