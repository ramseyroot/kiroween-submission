# PharmaDB: rules for Claude Code

This repo is checked by `pnpm check` (conformance rules, typecheck, tests). The rules are written for Kiro and live in `.kiro/steering/`. They apply to you too. Read them first:

@.kiro/steering/core-rules.md
@.kiro/steering/features.md
@.kiro/steering/strips.md
@.kiro/steering/steps-ui.md
@.kiro/steering/steps-pure.md
@.kiro/steering/steps-api.md
@.kiro/steering/steps-db.md

The full rule list is `docs/conformance-rules.md`. The change process is `docs/change-process.md`.

## Building UI

Start from `docs/ui-brief.md`. It lists every screen, the API fields each one shows, the fixed wording and the states to design.

1. **UI lives in its feature.** Components go in `src/features/<feature>/ui/<Component>/`. UI used by more than one feature goes in `src/shared/ui/`. A feature never imports another feature.
2. **One story file per component**, next to it: `<Component>/<Component>.stories.tsx`. Look at `src/features/products/ui/CheckPage/CheckPage.stories.tsx` and copy its shape. Each story is one end state: empty, loading, results, no entries, error, rate limited, and each card variant (long name, missing company, expired, withdrawn, status unknown).
3. **Check the stories.** Run `pnpm storybook` (port 6006) and look at every story at 360 px and at desktop width, in light and dark mode. Do not call a screen done until you have.
4. **Decisions as plain functions.** Labels, badges, addresses and error texts go in a file like `src/features/products/ui/check-view.ts`, with a table test. Components only draw.
5. **The UI shows what the API returns.** No product data, ranking or safety wording of its own. Never write "safe", "genuine" or "fake". Use the fixed wording in the brief.
6. **Route files are one line.** `src/app/**/page.tsx` re-exports the page from its feature. The page lives in `src/features/<feature>/page.tsx`.
7. **Colours come from theme variables**, never a fixed hex on a surface (country flag colours on the country tiles are the one exception). Set a background and its text colour together.
8. **Mobile first**, no sideways scroll at 360 px. Keep "Made with Kiro" with the Kiro logo in the footer of every page.
9. **No `console`** outside the logger adapter. Errors are returned as `Result` values, never as text.

## Process

- Every change starts with a spec in `.kiro/specs/<name>/`: requirements, design, `change-plan.md`, `tasks.md`. Editing an existing file in `src/features`, `src/shared`, `src/ports`, `src/adapters` or `src/lib` is blocked unless the committed plan with `status: active` lists it. Ask the user before you activate a plan.
- Append a row to the spec's `progress.md` before a task writes files and when it ends. Commit each task as `task(<spec>/<id>): <title>`.
- After adding or changing steps or strips run `pnpm conformance --write-catalog` and commit `docs/generated/`.
- Docs carry `created` and `updated` dates. Update `updated` when you change a doc.
- Never edit: `conformance.config.json`, `conformance.exceptions.json`, `scripts/conformance/rules/**`, `scripts/conformance/hooks/**`, `.kiro/hooks/**`, `.kiro/steering/**`. Do not add exceptions to pass a rule. Tell the user what change you want and why.
- Never commit to `main`. Work on `app/brief` or a feature branch.

## Before you finish

Run `pnpm check` and fix every item it lists, not only the first. It takes several minutes. Typecheck alone is `pnpm typecheck`, rules alone are `pnpm conformance`.
