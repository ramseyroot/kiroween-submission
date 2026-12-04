---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Llm Port

All tasks are sequential in the main tree. Every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(llm-port/<id>): <title>`. Run `pnpm check` before each commit.

- [x] 1. The `Llm` port and the step wiring
  - Mode: sequential
  - Writes: src/ports/llm.ts, src/lib/step.ts, tests/lib/step.test.ts
  - Port interface, types and zod input check. `llm` added to `PortName`, `Ports` and `StepCtx`.
  - _Requirements: 1.1 to 1.5_

- [x] 2. Canned adapter and the contract suite
  - Mode: sequential
  - Writes: src/adapters/llm/canned/**, src/adapters/llm/contract.test.ts
  - `createCannedLlm(rules)` with match, reply and fail rules, no network, stable usage counts. The contract suite runs against it.
  - _Requirements: 2.1 to 2.4, 6.1_

- [x] 3. Anthropic adapter with saved responses
  - Mode: sequential
  - Writes: src/adapters/llm/anthropic/**
  - `createAnthropicLlm(config, fetch)`, the error table with one test per row, the abort timeout, a test that the key never appears in logs or errors, and the contract suite run with saved responses.
  - _Requirements: 3.1 to 3.6, 4.1 to 4.4, 5.1, 5.2, 6.1, 6.2_

- [x] 4. Profiles, registry, compose and test ports
  - Mode: sequential
  - Writes: src/config/profiles.ts, src/config/registry.ts, src/config/compose.ts, src/config/profiles.test.ts, src/config/compose.test.ts, src/test-utils/ports.ts, src/app/runtime.test.ts
  - `canned` for `local`, `anthropic` for `dev` and `prod`. `ANTHROPIC_API_KEY` and `LLM_MODEL` read from config. The startup guard refuses `anthropic` without both.
  - _Requirements: 2.4, 3.2, 3.3, 3.6_

- [x] 5. Smoke script, scripts, docs and the protected config line
  - Mode: sequential
  - Writes: scripts/llm-smoke.ts, package.json, docs/provider-ports.md, docs/generated/catalog.md
  - `pnpm llm:smoke` prints model, token counts and duration, never the key or the reply. The user adds `ANTHROPIC_API_KEY` to `prodSecretNames` in `conformance.config.json`.
  - _Requirements: 5.1, 5.2, 6.3_
