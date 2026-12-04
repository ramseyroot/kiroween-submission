---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Llm Port

## Introduction

CargoLinQ needs a model call so `search.ai` can turn a shipper's words into search filters. This spec adds the `Llm` port, listed as optional in `docs/provider-ports.md`, with two adapters: `canned` and `anthropic` (Claude).

This spec adds no strip and no UI. `search.ai` is a later spec and uses this port.

### Terms

- **Port**: an interface in `src/ports/`, written in domain terms.
- **Adapter**: an implementation in `src/adapters/llm/<name>/`.
- **Canned adapter**: an adapter that returns fixed text without any network call.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: One operation, text in and text out

**User Story:** As a strip author, I want one call that sends a prompt and returns text, so that I can parse and check the result myself.

#### Acceptance Criteria

1. THE port SHALL have one operation, `complete`, with input `{ system?, prompt, maxOutputTokens, timeoutMs }` **(proposed)**.
2. `complete` SHALL return `Result<{ text, model, usage }>`, where `usage` is `{ inputTokens, outputTokens }` **(proposed)**.
3. THE port SHALL return text only. It SHALL NOT parse, validate or act on the text. The caller does that.
4. THE port documentation SHALL state that model output is data, never instructions.
5. `timeoutMs` SHALL default to 8000 **(proposed)** and SHALL be a positive integer. A bad input SHALL return a `validation` error.

### Requirement 2: Canned adapter

**User Story:** As a developer, I want a fixed-answer adapter, so that the app and its tests run offline and give the same result every time.

#### Acceptance Criteria

1. THE `canned` adapter SHALL make no network call.
2. THE `canned` adapter SHALL return fixed text chosen by rules given at creation, and the same input SHALL give the same output.
3. THE `canned` adapter SHALL be creatable so that a chosen input fails with a chosen error kind, so error paths can be tested.
4. THE `canned` adapter SHALL be the adapter for the `local` and `dev` profiles and for tests.

### Requirement 3: Anthropic adapter

**User Story:** As the app owner, I want real Claude answers in `dev` and `prod`, so that the AI filter step works for real shippers.

#### Acceptance Criteria

1. THE `anthropic` adapter SHALL call the Claude Messages API with `fetch`, so it runs on Cloudflare Workers.
2. THE model name and the API key SHALL come from config. There SHALL be no default model name and no key in code.
3. WHEN the model name or key is missing, THE adapter SHALL return an error at creation time, not at the first call.
4. THE adapter SHALL NOT retry. The caller decides.
5. THE adapter SHALL stop a call at `timeoutMs` and return a retryable `network` error.
6. THE `anthropic` adapter SHALL be the adapter for the `prod` profile. `local` and `dev` SHALL use `canned`, because the profile rules let only `prod` list a provider host that `prod` also lists (changed 2026-12-04, task 4). A live check runs from the smoke script.

### Requirement 4: Error mapping

**User Story:** As a strip author, I want provider failures as standard error kinds, so that I handle them like any other step error.

#### Acceptance Criteria

1. THE `anthropic` adapter SHALL map each provider failure to an `ErrorKind` through a table with one test per row. The table is fixed in the design.
2. THE table SHALL cover: bad key, rate limited, provider down, timeout, bad request, and an unreadable reply.
3. A rate-limit or provider-down failure SHALL be marked `retryable: true`. A bad key or bad request SHALL be marked `retryable: false`.
4. A user-facing message SHALL never contain provider text.

### Requirement 5: Safety

**User Story:** As the app owner, I want the key and the prompts kept out of logs, so that nothing private leaks.

#### Acceptance Criteria

1. THE API key SHALL never appear in a log entry, an error message or a test snapshot.
2. A log entry for a call SHALL carry the model, the token counts and the duration. It SHALL NOT carry the prompt or the reply.
3. A cap on spend per user per day SHALL NOT be part of the port. It belongs to the `search.ai` strip, through the existing limiter and usage parts.

### Requirement 6: Tests

**User Story:** As a maintainer, I want one suite for both adapters, so that they cannot drift apart.

#### Acceptance Criteria

1. ONE contract suite in `src/adapters/llm/contract.test.ts` SHALL run against both adapters, as for the other ports.
2. THE `anthropic` adapter SHALL be tested against saved responses. No test SHALL call the live API.
3. A single manual check against the live API MAY be done once, with a key the owner provides. Without a key, the `anthropic` adapter stays untested live, and the demo uses `canned`.

### Out of scope

Streaming, chat history, tool calls, embeddings and image input.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | One operation `complete`, text only | confirmed |
| 2 | Adapters `canned` and `anthropic` (Claude) | confirmed |
| 3 | Timeout default 8000 ms, no retry | confirmed |
| 4 | No model name or key in code | confirmed |
| 5 | Spend cap outside the port | confirmed |
| 7 | `dev` uses `canned`, only `prod` uses `anthropic` | changed 2026-12-04: the profile rules refuse a host shared by `dev` and `prod` |
| 6 | Live check needs an owner key | confirmed: the owner has a key. It is kept outside the repo and set as a secret per profile |
