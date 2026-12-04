---
status: active
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Llm Port

The catalog (`docs/generated/catalog.md`) was read. No step uses a model, and none is reused or changed. This spec adds a port and its adapters only. It adds no step and no strip.

## Strips in this spec

None.

## Steps

None. The `search.ai` strip, in a later spec, will add the step that uses `llm`.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/lib/step.ts | 1 | `PortName` gets `llm`, `Ports` gets `llm`, and `StepCtx` gets an `llm` part |
| src/features/profile/** | none | The example feature is not edited |

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/config/profiles.ts, registry.ts, compose.ts, profiles.test.ts, compose.test.ts | 4 | Adapter keys: `canned` for `local`, `anthropic` for `dev` and `prod`. The two config names |
| src/test-utils/ports.ts | 4 | The `canned` adapter for tests |
| src/app/runtime.test.ts | 4 | The prod test env gets the two new names, because prod now needs them |
| package.json | 5 | The `llm:smoke` script |
| docs/provider-ports.md | 5 | The adapter list for `Llm` |
| docs/generated/catalog.md | 5 | Regenerated |
| conformance.config.json | 5 | `prodSecretNames` gets `ANTHROPIC_API_KEY` (protected, the user makes this one-line change) |

## New files

- `src/ports/llm.ts` (task 1)
- `src/adapters/llm/canned/**` and `src/adapters/llm/contract.test.ts` (task 2)
- `src/adapters/llm/anthropic/**`, with `fixtures/` (task 3)
- `scripts/llm-smoke.ts` (task 5)

## Affected strip tests

Task 1 edits library code that every strip runs through, so the example strips' tests run as affected tests:

- src/features/profile/strips/profile.save.strip.test.ts
- src/features/profile/strips/profile.view.strip.test.ts

## Execution mode

All tasks are sequential in the main tree. Tasks 2 and 3 only create new files and could run in worktrees, but the host is low on memory, so they run one at a time.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree | confirmed (user, 2026-12-04) | Low memory on the host |
| CP2 | Protected file | The user edits `conformance.config.json` for `ANTHROPIC_API_KEY` | confirmed (user, 2026-12-04) | The agent may not edit protected files |
| CP3 | Commits | One commit per task | confirmed (user, 2026-12-04) | As in the earlier specs |
