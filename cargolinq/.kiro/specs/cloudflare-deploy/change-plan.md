---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Cloudflare deploy

The catalog was read. This spec adds no step and no strip. It adds an adapter, a profile and build setup.

## Strips in this spec

None.

## Steps

None.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/adapters/database/contract.test.ts | 1 | The adapter name check accepts `d1` too |
| src/features/** | none | Not edited |

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/config/registry.ts | 1 | The `d1` database entry, and the binding in the settings |
| src/config/profiles.ts, src/config/profiles.test.ts | 1 | `d1` in the database choices, and the `workers` profile |
| src/config/compose.ts, src/config/compose.test.ts | 1 | Pass the binding, and skip the file path rules for `d1` |
| src/app/runtime.ts | 1 | Read the Worker environment and pass the binding |
| package.json, pnpm-lock.yaml, pnpm-workspace.yaml | 2 | The build packages and scripts |
| .gitignore | 2 | Ignore `.cloudflare/`, `/dist/`, `.vinext/` |
| README.md | 3 | The live URL |

## New files

- `src/adapters/database/d1/**`, `src/app/cloudflare-env.ts` (task 1)
- `vite.config.ts`, `cloudflare.config.ts` (task 2)
- `docs/deploy.md` (task 3)

## Affected strip tests

Task 1 edits the runtime, which every page uses. The strip tests of every feature run as affected tests.

## Execution mode

All tasks are sequential in the main tree.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Source | Copy from the products API, change only names and the `llm` line | confirmed (user, 2026-12-04) | It is already live and tested |
| CP2 | Commits | One commit per task | confirmed (user, 2026-12-04) | As before |
