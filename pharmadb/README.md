# PharmaDB (NAFDAC and Ghana FDA registers)

PharmaDB is a website and an API to check a food, drug, cosmetic or device against the NAFDAC (Nigeria) and Ghana FDA registers. Type a name, a brand, an ingredient or a registration number. Spelling mistakes and common names are fine, and Nigeria and Ghana are always searched one at a time.

Status: PharmaDB, the API, the Cloudflare deploy and the two register scrapers are built. The scrapers run on GitHub Actions every hour and fill the database slowly on the free Cloudflare plan. See `docs/plan/` for the plan, `docs/deploy.md` for the deploy and `.kiro/specs/` for the specs.

## Made with Kiro

This app was made with [Kiro](https://kiro.dev), and the work shows in the repository:

- **Specs first.** Every change has a spec in `.kiro/specs/<name>/`: requirements, design, change plan and tasks, each reviewed before the next. The specs for this app are `products-search`, `cloudflare-deploy`, `check-page`, `ui-redesign`, `pharmadb-brand`, `nafdac-scrape` and `ghana-scrape`, on top of the four template specs.
- **Plans enforced by hooks.** A Kiro hook blocks edits to existing files that the committed change plan does not list, and a Stop hook sends the agent back until `pnpm check` passes.
- **Checks, not memory.** Forty-five rules, the typecheck and all tests run in one command (`pnpm check`). Errors are values, never text that looks like data.
- **A record of the work.** `progress.md` in each spec logs every task, every plan change and every correction, and git has one commit per task.

The site footer carries a "Made with Kiro" link on every page.

# Skeleton Crew (the template this app started from)

A template for building apps like Lego, in code that is meant to last.

Built with Kiro for the Kiroween 2026 hackathon (Skeleton Crew category). Two applications were built from it: PharmaDB (`pharmadb/`), a website and API for the NAFDAC and Ghana FDA registers, and CargoLinQ (`cargolinq/`), a directory of logistics companies in Ghana. Both are in the submission repository next to this template. Each is developed in its own repository.

## The three promises

**1. Build like Lego.** Add or remove a feature or a provider cleanly, without hunting through nested code.
- A feature is a strip: one file that lists its steps, what it may touch, and what happens when a step fails.
- A provider (database, cache, storage, logging, error tracking, metrics) sits behind a port. Swapping one means one adapter folder and one setting. Steps and strips never change.
- A generated catalog lists every step and strip and who uses it, so you can see what removing something touches before you do it.

**2. Good code, not prototype code.** Every step declares its input, output and permissions. Errors are values (`Result`), never strings that look like data. Every port has a shared contract test suite that all its adapters must pass. Forty-five rules are checked by one command, and Kiro hooks stop an AI agent from finishing, or editing code its plan did not cover, until the checks pass.

**3. The parts prototypes skip.** Observability (every log line carries a strip reference, payloads are redacted in production, an error reporter and metrics with per-step timings), validated config that stops the app at startup on a bad setting, development data kept apart from production data, an offline local mode, and real tests.

## Honest status

| Promise | Built | Not built yet |
|---|---|---|
| Lego | Feature folders (one folder per feature), `pnpm feature disable/enable/prune`, ports with two or three adapters each, the catalog, permission budgets, profiles that pick adapters, rules that keep features independent and flag unused steps | Adding an adapter still means one line in the adapter registry. Pulling a feature from a newer version of the template is not built |
| Good code | Result type, manifests, contract suites, the checker, hooks, about 760 tests (all offline) | |
| Parts prototypes skip | Logger with redaction, error reporter and metrics ports, step and strip timings, profile gating, startup guards, offline mode | Hosted error-tracking and metrics adapters, passing the strip reference on outgoing HTTP calls, health check endpoint, audit log, alerting. Hosted error-tracking adapters stay planned. The Paystack adapter is built from documented request shapes and has not been run against a live account |

**Lego, concretely.** A feature is one folder, `src/features/<name>/`, holding its steps, strips, domain, UI, actions, page and tests, plus a small `feature.json`. `pnpm feature disable <name> --yes` switches it off (its route stub and its line in `src/app/features.ts` go, the folder stays and stays tested), `enable` switches it back on, and `prune` deletes a disabled one for good. Every command prints a plan first and refuses to run with uncommitted changes, so git can always undo it. Features cannot import each other (rule R42).

An illustrated summary of the build is `docs/today/index.html` (open it in a browser). Start with `docs/README.md`.

## Run it

Needs Node 24 or newer and pnpm 11.

```
pnpm install
pnpm check            # conformance rules, typecheck, all tests (about 75 s)
pnpm test             # tests only, all offline
pnpm dev              # the example page, APP_ENV=local, http://localhost:3000
pnpm storybook        # component stories, http://localhost:6006
```

`pnpm dev` creates its local database and files under `.data/local/` (ignored by git) and adds test users, test products and one local account (`demo@example.com`, local only, never on the live site). No network is needed.

## Screens

One look for the whole site (IBM Plex type, ruled lines, a neutral palette, light and dark), mobile first from 360 px. The design brief is `docs/ui-brief.md`; each component has a Storybook story (`pnpm storybook`).

| Screen | Path | Feature |
|---|---|---|
| Landing | `/` | `site` |
| Check a product, and Results | `/check`, `/check?country=&q=`, `/ng`, `/gh` | `products` |
| API & services | `/services` | `site` |
| Pricing | `/pricing` | `billing` |
| Docs | `/docs` | `site` |
| Log in, Sign up, Log out | `/login`, `/signup`, `POST /logout` | `accounts` |
| API keys | `/keys` | `api-keys` |
| Usage | `/usage` | `usage` |
| Billing | `/billing` | `billing` |
| Not found, error | any unknown address | `src/app/not-found.tsx`, `src/app/error.tsx` |

The `site` feature owns the pages about PharmaDB itself (Landing, API & services, Docs). Its content is data in `src/features/site/ui/site-view.ts` and `docs-view.ts`, and `tests/e2e/ui-copy.test.ts` fails if the limits shown drift from the stored plans.

## Where things are

| Folder | Contents |
|---|---|
| `src/lib/` | `Result`, `defineStep`, `defineStrip`, the cache envelope |
| `src/ports/`, `src/adapters/` | Eleven ports (the original eight, plus Auth, Payments and RateLimiter) and their adapters, with contract tests |
| `src/config/` | Profiles, the adapter registry, startup checks |
| `src/features/` | One folder per feature: `profile` (the example), `products`, `site`, `accounts`, `api-keys`, `billing`, `usage` |
| `src/shared/` | Steps and UI used by more than one feature: the theme, header, footer, logo, country picker, status badge, account menu, and the country list |
| `src/app/` | Layout, route stubs, the feature list, the runtime |
| `scripts/conformance/` | The checker, hooks and worktree command |
| `.kiro/` | Kiro specs, steering and hooks used to build this |
| `docs/` | Design documents, decisions, and the generated catalog |

## License

Copyright (C) 2026 Ramsey Selase Gborgla.

Licensed under the GNU Affero General Public License v3.0 only (AGPL-3.0-only). See `LICENSE`.
