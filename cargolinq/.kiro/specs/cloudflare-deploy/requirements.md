---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Cloudflare deploy

## Introduction

The contest needs a URL to a working app. CargoLinQ keeps its data in a local file, so it cannot run on a host today. This spec puts it on Cloudflare Workers with a D1 database, as the products API already does (`/home/ramsey-root/dev_env/nafdac-fda-api`, spec `cloudflare-deploy`). It ports that work: the D1 database adapter, a `workers` profile, the Worker environment, and the build and deploy setup.

The deployed app is a demo: it starts with the seed companies, the AI box uses the three demo phrases, and payments are fake. A real production setup is a later spec.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: The app runs on Cloudflare Workers

1. THE app SHALL build and run as one Worker named `cargolinq` **(proposed)**, on the same Cloudflare account as the products API, at `https://cargolinq.kampuscrave.workers.dev` **(proposed)**.
2. THE build SHALL use `vinext` and the Cloudflare Vite plugin, as the products API does.
3. `next dev`, `next build` and the tests SHALL still work in Node, as now.

### Requirement 2: A D1 database adapter

1. A `d1` database adapter SHALL be added, copied from the products API, and SHALL pass the database contract suite.
2. THE adapter SHALL keep each call small, as the products API's adapter does.
3. THE D1 database SHALL be named `cargolinq-db` **(proposed)**.

### Requirement 3: A `workers` profile

1. A new profile `workers` SHALL use: database `d1`, storage `memory`, cache `memory`, auth `local`, payments `fake`, limiter `memory`, llm `canned` **(proposed)**.
2. `local`, `dev` and `prod` SHALL NOT change.
3. THE startup guard SHALL refuse the `d1` database when the Worker has no `DB` binding.

### Requirement 4: Demo data

1. THE Worker SHALL set `APP_SEED=1` **(proposed)**, so the 12 seed companies and the demo account are added at the first start. The seeds are idempotent, so later starts add nothing.
2. THE AI box SHALL answer the three demo phrases with no model and no key.

### Requirement 5: Checks and docs

1. Conformance, typecheck and the tests SHALL pass after each task.
2. `docs/deploy.md` SHALL say how to deploy, where the app is, and what is fake.
3. After the deploy, the list page, a company page, the search API and the AI search SHALL be checked against the live URL.

### Out of scope

Real payments, the real model, a custom domain, backups and a separate production database.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | Worker `cargolinq` on the products API's Cloudflare account | confirmed |
| 2 | D1 database `cargolinq-db` | confirmed |
| 3 | Profile `workers`: d1, fake payments, canned model | confirmed |
| 4 | `APP_SEED=1` on the Worker for the demo data | confirmed |
