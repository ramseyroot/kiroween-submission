# Kiroween 2026 submission: Skeleton Crew

Category: **Skeleton Crew**. Built with [Kiro](https://kiro.dev).

**Video (2:27):** https://youtu.be/WuLklX-eXhs

This repository holds three folders:

| Folder | What it is | Live |
|---|---|---|
| `skeleton-crew/` | The template. Apps are built from it like Lego. | none (a template) |
| `pharmadb/` | App 1. A website and API to check a product against the NAFDAC (Nigeria) and Ghana FDA registers. | https://nafdac-fda-api.kampuscrave.workers.dev |
| `cargolinq/` | App 2. A directory of logistics companies in Ghana, with an AI box that picks the search filters. | https://cargolinq.kampuscrave.workers.dev |

Both apps were made by copying `skeleton-crew/` and adding features. Each folder is a full copy of that project's source, with its own `README.md`, `docs/`, `.kiro/` and tests. The projects are developed in their own repositories. This repository is a snapshot made on 2026-12-04 for the submission.

## 1. The template: `skeleton-crew/`

A template for building apps like Lego, in code that is meant to last.

- **Features are strips.** One folder per feature (`src/features/<name>/`). One command (`pnpm feature disable <name>`) switches a feature off.
- **Providers sit behind ports.** Database, cache, storage, logging, error tracking and metrics each have a port, adapters and a shared contract test. Swapping a provider means one adapter and one setting.
- **Errors are values.** Steps return `Result`, never an error written as text.
- **The parts prototypes skip.** Redacted logs, validated config that stops the app at startup, development data kept apart from production data, rate limits, API keys, billing and usage.
- **A checker.** `pnpm check` runs 45 rules, the typecheck and all tests in one command. It also builds a catalog of every step and strip (`docs/generated/catalog.md`).

Start with `skeleton-crew/README.md` and `skeleton-crew/docs/README.md`.

## 2. App 1: `pharmadb/`

Type a name, a brand, an ingredient or a registration number. PharmaDB answers from the NAFDAC or the Ghana FDA register. Spelling mistakes and common names work. The two registers are never mixed: every search names one country (`NG` or `GH`).

- Website with a check page, pricing, API keys, usage, billing and docs.
- Public search and a keyed API (`/api/v1/products/<country>/<id>`).
- Two scrapers run on GitHub Actions every hour and fill the database with the register entries.
- Runs on Cloudflare Workers with a D1 database.
- Notes: `pharmadb/docs/deploy.md`, `pharmadb/docs/plan/`.

## 3. App 2: `cargolinq/`

A shipper finds a logistics company by cargo, vehicle and region, or types a sentence and the AI picks the filters. Companies on the platform are verified. Companies listed from other sources are marked "No account".

- Search, company pages, company sign-up and a company form, prices in Ghana cedis.
- The AI box goes through an `Llm` port. Production uses an Anthropic model. Local and demo use fixed answers with no model.
- Runs on Cloudflare Workers with a D1 database.
- Demo sign-in: `demo@example.com` / `demo-password-123`. Payments are fake. The AI box knows three phrases on the demo: "tyres to Kumasi", "medicine to Tamale", "frozen food in Accra".
- Notes: `cargolinq/docs/deploy.md`, `cargolinq/docs/plan/`.

## Made with Kiro

Both live sites show a "Made with Kiro" link in the footer of every page. It points to [kiro.dev](https://kiro.dev).

## How Kiro was used

Every one of the three folders carries a `.kiro/` directory:

- **Specs first** (`.kiro/specs/<name>/`). Each change has requirements, design, a change plan and tasks. Each is reviewed before the next. PharmaDB has 11 specs and CargoLinQ has 12 (each includes the template's 4). Every spec has a `progress.md` that logs each task.
- **Hooks** (`.kiro/hooks/`). A Stop hook runs `pnpm check` and sends the agent back until it passes. A PreToolUse hook blocks an edit to an existing file that the committed change plan does not list.
- **Steering** (`.kiro/steering/`). Rules loaded by file pattern.
- **Change process.** A change plan counts only when the user commits it with `status: active`. Tasks that edit existing files run one at a time. Tasks that only create files run in parallel in their own git worktrees.
- **One commit per task**, named `task(<spec>/<n>): <title>`.

The submission checklist, the write-up and the video script are in [`KIROWEEN.md`](KIROWEEN.md). The `docs/kiroween-*.md` files inside each folder are the working notes kept during the build, and they show the plan as it stood on their dates.

## Run an app

Needs Node 24 or newer and pnpm 11. In `pharmadb/` or `cargolinq/`:

```
pnpm install
pnpm check          # rules, typecheck and tests
pnpm dev            # local, with seed data and no real providers
pnpm deploy:vinext  # Cloudflare Workers (needs `npx cf auth login`)
```

## Things to know

- The CargoLinQ demo password is public. Payments on both sites are fake.
- PharmaDB fills its database slowly on the free Cloudflare plan (about 40,000 writes a day per scraper), so a search may find few entries until the scrapes finish.
- The Ghana FDA site has an expired certificate. The Ghana scraper skips the certificate check for that one host, and every Ghana record says so.
- The contest rules require both sites to stay online until the judging period ends on January 29, 2027.
