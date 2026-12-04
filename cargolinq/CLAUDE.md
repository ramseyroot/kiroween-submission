# CargoLinQ: rules for Claude Code

This file makes Claude Code follow the same rules as Kiro. The rules live in `.kiro/steering/`. Claude Code does not read that folder on its own, so they are imported here. Keep one copy: change the steering file, not this one.

@.kiro/steering/core-rules.md
@.kiro/steering/features.md
@.kiro/steering/strips.md
@.kiro/steering/steps-pure.md
@.kiro/steering/steps-db.md
@.kiro/steering/steps-api.md
@.kiro/steering/steps-ui.md
@.kiro/steering/ports-adapters.md
@.kiro/steering/environments.md

## UI rules (from `docs/function-strips-plan.md`, section 14)

- A component receives data and `Result`-shaped props. It never imports or calls a strip. Pages and Server Actions call strips.
- Every component that shows a strip result has a story file next to it: `ui/<Name>/<Name>.stories.tsx`.
- One story per end state of the strip it shows: loading, success, empty, user error (a written message) and internal error (the generic text and the reference code).
- Build story data with `okResult` and `errResult` from `src/test-utils/fixtures.ts`. Do not mock the network.
- Show a failure with `src/shared/ui/Toast/Toast.tsx`. Never show an error's own message for an internal error.
- The UI shows only what the API or strip returns. It holds no company data of its own.
- The inputs and outputs of every screen are in `docs/ui-contract.md`. Keep it in step with the screens.
- No console output outside the logger adapter.

## How to work

- Start with a spec, as in `docs/change-process.md`: requirements, design, change plan, tasks. Show every default as a proposal first.
- The change plan must list every existing file you edit, and the user commits it with `status: active` before the edits.
- Append a `started` row to the spec's `progress.md` before a task writes files, and a `done` row when it ends.
- Never edit protected files: `conformance.config.json`, `conformance.exceptions.json`, `scripts/conformance/rules/**`, `scripts/conformance/hooks/**`, `.kiro/hooks/**`, `.kiro/steering/**`. Say what change you want and why.
- Before you finish, run `pnpm check` and fix every item it lists. It is not run for you in Claude Code unless the hooks in `.claude/settings.json` are set up.
- Never commit to `main`. Work on a feature branch.

## Gaps to know about

- No conformance rule checks that a story exists. Check it yourself for each component.
- `.kiro/hooks/enforcement.json` only runs in Kiro. The same scripts are in `scripts/conformance/hooks/`.
