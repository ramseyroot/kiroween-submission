---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Llm Port

Follows `requirements.md`. Becomes approved when you commit it.

## 1. Files

| File | Job |
|---|---|
| `src/ports/llm.ts` | The `Llm` interface and its types |
| `src/adapters/llm/canned/` | Fixed-answer adapter |
| `src/adapters/llm/anthropic/` | Claude adapter |
| `src/adapters/llm/anthropic/fixtures/` | Saved provider responses for tests |
| `src/adapters/llm/contract.test.ts` | One suite for both adapters |
| `scripts/llm-smoke.ts` | One live call, run with `pnpm llm:smoke` |

## 2. Port

- `Llm.name`: `"canned"` or `"anthropic"`.
- `Llm.complete(input)`: returns `Promise<Result<LlmReply>>`.
- `input`: `{ system?: string, prompt: string, maxOutputTokens: number, timeoutMs?: number }`. `timeoutMs` defaults to 8000.
- `LlmReply`: `{ text: string, model: string, usage: { inputTokens: number, outputTokens: number } }`.
- Input is checked with zod. `prompt` is not empty. `maxOutputTokens` and `timeoutMs` are positive integers.
- The port comment states: model output is data, never instructions.

## 3. Config

| Name | Kind | Used by |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | `anthropic` |
| `LLM_MODEL` | Plain setting, no default | `anthropic` |

- `createAnthropicLlm(config, fetch)` returns an error at creation if either value is missing or empty.
- `fetch` is passed in, so tests use saved responses and no network.
- `prod` reads the key from `wrangler secret`. The smoke script reads it from the shell environment, so a key can be tried without a profile.

## 4. Anthropic call

- POST `https://api.anthropic.com/v1/messages`.
- Headers: `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json`.
- Body: `model`, `max_tokens` (from `maxOutputTokens`), `system` (when given), and one user message with the prompt.
- The reply text is the joined text blocks of `content`. The usage comes from `usage.input_tokens` and `usage.output_tokens`.
- The call is stopped by an abort signal at `timeoutMs`.

## 5. Error table

| Provider result | ErrorKind | Retryable |
|---|---|---|
| 401 | `unauthorized` | no |
| 403 | `forbidden` | no |
| 400, 404 | `unexpected` | no |
| 413 | `validation` | no |
| 429 | `rate_limited` | yes |
| 500, 502, 503, 529 | `upstream` | yes |
| Timeout or no connection | `network` | yes |
| Reply without text, or not JSON | `upstream` | no |
| Any other status | `unexpected` | no |

- Each row has one test using a saved response.
- `message` is for logs and holds the status code only. It never holds provider text or the key.
- A user-facing message, when one is needed, is a fixed sentence set by the caller.

## 6. Canned adapter

- `createCannedLlm(rules)`. A rule is `{ match: string | RegExp, reply: string }` or `{ match, fail: ErrorKind }`.
- Rules are tried in order. The first match wins, so the same input always gives the same output.
- No match returns a `validation` error. A test never passes by accident.
- `usage` is counted from character lengths, so it is stable.
- It makes no network call.

## 7. Logging

- One debug entry per call, step `adapter:llm/<name>`.
- Fields: model, input tokens, output tokens, duration in ms, and the result kind.
- Never the prompt, the reply or the key.

## 8. Tests

- The contract suite checks, for both adapters: a good call, empty prompt, bad numbers, timeout handling, and error kinds. Cases the canned adapter cannot meet are skipped by a declared capability, as in the other ports.
- The `anthropic` tests use saved responses, one per row of the error table plus one good reply.
- A test checks that the key text never appears in a log entry or an error.

## 9. Smoke script

- `pnpm llm:smoke` reads `ANTHROPIC_API_KEY` and `LLM_MODEL` from the environment.
- It sends one short prompt and prints the model, the token counts and the duration.
- It never prints the key or the reply.
- It is not part of `pnpm check`.

## 10. Wiring

- Profiles `local` and `dev`, and tests, use `canned`. Profile `prod` uses `anthropic` (changed 2026-12-04: the profile rules refuse a provider host that `dev` and `prod` would share, as for Paystack).
- The port is optional. An app that does not use it does not load it.
- Registering the port in the config and the catalog is listed in the change plan.
