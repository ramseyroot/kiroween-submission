---
created: 2026-12-04
updated: 2026-12-04
---

# Progress: llm-port

Append-only. Format and resume procedure: `docs/change-process.md`, section 7.

| When (UTC) | Task | State | Commit | Files | Next |
|---|---|---|---|---|---|
| 2026-12-04 | plan | done | this | requirements.md, design.md, change-plan.md, tasks.md | User commits the change plan with `status: active`. Then start task 1 |
| 2026-12-04 00:46 | 1 | started | | src/ports/llm.ts, src/lib/step.ts, tests/lib/step.test.ts | Write the port, wire step.ts |
| 2026-12-04 00:58 | 1 | done | this | src/ports/llm.ts, src/lib/step.ts, tests/lib/step.test.ts | Task 2. Note: R18 and R19 fail until tasks 2 and 3 add two adapters and the contract suite. step.test.ts passes (23). pnpm check cannot run here (node_modules is a link to skeleton-crew), so run node scripts/conformance/check.ts and node --test directly |
| 2026-12-04 00:59 | 2 | started | | src/adapters/llm/canned/**, src/adapters/llm/contract.test.ts | Write canned adapter and contract suite |
| 2026-12-04 01:08 | 2 | done | this | src/adapters/llm/canned/**, src/adapters/llm/contract.test.ts | Task 3. canned.test.ts passes (17), typecheck clean. R18 still needs the anthropic adapter |
| 2026-12-04 01:09 | 3 | started | | src/adapters/llm/anthropic/** | Write anthropic adapter, fixtures, tests |
| 2026-12-04 01:24 | 3 | done | this | src/adapters/llm/anthropic/** | Task 4. anthropic.test.ts passes (33), typecheck clean. Added an optional logger to the adapter config (design 7) |
| 2026-12-04 01:25 | 4 | started | | src/config/profiles.ts, registry.ts, compose.ts, profiles.test.ts, compose.test.ts, src/test-utils/ports.ts | Wire profiles and compose |
| 2026-12-04 01:52 | 4 | done | this | src/config/{profiles,registry,compose}.ts and tests, src/test-utils/ports.ts, src/app/runtime.test.ts | Task 5. Full unit tests: 833 run, runtime.test fixed, config tests 31 pass, conformance PASSED. Change: dev uses canned, only prod uses anthropic (profile rules refuse a shared host). Spec and architecture docs updated. src/app/runtime.test.ts added to the plan |
| 2026-12-04 01:53 | 5 | started | | scripts/llm-smoke.ts, package.json, docs/provider-ports.md, docs/generated/catalog.md | Smoke script and docs |
| 2026-12-04 02:00 | 5 | done | this | scripts/llm-smoke.ts, package.json, docs/provider-ports.md | User adds ANTHROPIC_API_KEY to prodSecretNames in conformance.config.json (line 25, protected). Then run pnpm llm:smoke with a key in the shell. Conformance PASSED, typecheck clean, smoke script stops cleanly without a key |
