---
status: done
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 contract.test.ts added to task 1 (name check)
---

# Change Plan: Cloudflare Deploy and D1 (R3)

The catalog (`docs/generated/catalog.md`) was read. This spec adds an adapter, configuration and deploy files. It adds no steps and no strips, and it changes none.

## Strips in this spec

None.

## Steps

None. The D1 adapter is an adapter (`src/adapters/database/d1/`), not a step.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/adapters/database/contract.test.ts | 1 | The test of the adapter name accepts only memory and sqlite. It must accept d1 (one word in a list) |
| src/config/registry.ts | 2 | Add the `d1` database entry and `d1` in settings |
| src/config/profiles.ts | 2 | Add `d1` to the database choices, and a new `workers` profile that uses it with memory storage. `dev` does not change |
| src/config/compose.ts | 2 | Pass the binding into settings, and skip the file path rules for `d1` |
| src/config/compose.test.ts | 2 | Cover a profile that uses `d1` with and without a binding |
| src/config/profiles.test.ts | 2 | Cover the `workers` profile |
| src/app/runtime.ts | 2 | Read the Worker environment and pass the binding |
| package.json | 3 | Scripts and dependencies from `vinext init` |
| pnpm-lock.yaml | 3 | Lock for the new dependencies |
| pnpm-workspace.yaml | 3 | Allow the `workerd` build script |
| .gitignore | 3 | Ignore `.cloudflare/`, `/dist/`, `.vinext/` |

New files: `src/adapters/database/d1/**`, `src/app/cloudflare-env.ts`, `vite.config.ts`, `cloudflare.config.ts`, `docs/deploy.md`, `scripts/demo-dump.ts`.

## Affected strip tests

`src/config/compose.test.ts`, `src/config/profiles.test.ts` and `src/app/runtime.test.ts` run again after task 2, because the profiles and the runtime they cover change. No strip uses these files directly.
