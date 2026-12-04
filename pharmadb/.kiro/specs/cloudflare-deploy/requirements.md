---
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 requirement 2.2, new workers profile instead of changing dev
---

# Requirements Document: Cloudflare Deploy and D1 (Release R3)

## Introduction

Release R3 of `docs/plan/04-features.md`: the products API from `.kiro/specs/products-search/` runs as a Cloudflare Worker with a D1 database, at a public URL. The spike (`docs/plan/02-architecture.md`, "Spike result") showed that Next.js builds and starts on Workers through vinext, and named the three blockers: `APP_ENV` is not set, the `sqlite` database adapter needs `node:sqlite`, and the `fs` storage adapter needs the file system.

It does not cover: scraping (R2), the Ghana ingest endpoint, rates and billing wiring (R4), a custom domain, caching, image optimization, and the `prod` profile with real payments. Those are later.

**Time:** the Kiroween deadline is Dec 4, 2026, 2:00 PM PT. This spec is the smallest path to a public URL.

### Terms

- **D1**: Cloudflare's SQLite database, used from a Worker through a binding (`env.DB`).
- **Binding**: a named resource a Worker receives from Cloudflare.
- **Demo deploy**: a deploy on the `workers` profile with the 30 demo products loaded. The `prod` profile never seeds.

### Proposed defaults

Values marked **(proposed)** become decisions when you confirm them in the last section.

---

## Requirements

### Requirement 1: A D1 database adapter

**User Story:** As the app owner, I want the Database port to run on D1, so that the same features work on Workers.

#### Acceptance Criteria

1. THE adapter SHALL live in `src/adapters/database/d1/` and implement the Database port.
2. IT SHALL pass the same contract suite as the memory and SQLite adapters (`src/adapters/database/contract.test.ts`), run against a test double of the D1 binding built on `node:sqlite`.
3. `batch` SHALL be atomic (all operations or none) and SHALL name the failing operation in its error, as the port says.
4. Unique and not-null failures SHALL map to `conflict` and `validation`. A failure of D1 itself SHALL map to `network` or `unexpected`. Nothing SHALL throw out of a port method.
5. `migrate` SHALL be idempotent and SHALL work on an empty D1 database at the first request.
6. THE adapter SHALL not import `node:*` modules.
7. THE adapter SHALL be proven once in the Worker runtime (workerd, local D1) by a recorded manual run, because the test double does not prove D1's own behaviour. **(proposed)**

### Requirement 2: Configuration for Workers

**User Story:** As the app owner, I want the Worker to start from its own settings, so that no file system or Node-only module is needed.

#### Acceptance Criteria

1. THE profile adapters SHALL include `d1` as a database choice, registered in the adapter registry, with no outside hosts.
2. A new profile `workers` SHALL use `d1` for the database and `memory` for storage, with the other adapters as in `dev`. THE `local`, `dev` and `prod` profiles SHALL not change. **(proposed)**
3. `APP_ENV`, `APP_SEED` and `APP_NAME` SHALL come from Worker variables. WHERE `process.env` is empty, the runtime SHALL read them from the Worker environment.
4. THE D1 binding SHALL be passed to the registry through the settings, not imported by the adapter.
5. A profile that uses `d1` without a binding SHALL stop at startup with a message that names `DB`.
6. THE `prod` profile SHALL stay as it is. It SHALL still refuse the `sqlite` adapter's file path rules and SHALL not seed.

### Requirement 3: Build and run as a Worker

**User Story:** As the app owner, I want one command to build and one to deploy, so that I can ship quickly.

#### Acceptance Criteria

1. THE repo SHALL contain `vite.config.ts` and `cloudflare.config.ts` as made by `vinext init --platform=cloudflare` with `--cdn-cache=none --data-cache=none --image-optimization=none --no-prerender`. **(proposed)**
2. `package.json` SHALL have `build:vinext`, `start:vinext` and `deploy:vinext`. The existing `next` scripts SHALL keep working.
3. `pnpm check` SHALL still pass, and `.cloudflare/` and `/dist/` SHALL be ignored by git.
4. THE Worker config SHALL declare the D1 binding `DB` and the variables of requirement 2.3.
5. A local run of the built Worker (`vite preview`, local D1) SHALL answer: a lookup, a search with a typo, and a request without a key (401).

### Requirement 4: Deploy

**User Story:** As the app owner, I want a public URL for the demo.

#### Acceptance Criteria

1. THE deploy SHALL need only a Cloudflare login or API token that the owner supplies. The agent SHALL not store or print it.
2. THE steps to create the D1 database, set variables and deploy SHALL be written in `docs/deploy.md`, with the exact commands.
3. AFTER the deploy, a lookup and a search on the public URL SHALL return the demo products, and the result SHALL be recorded in the progress log.
4. A demo API key SHALL be created for the video and shown only to the owner. **(proposed)**

## Confirmed decisions

| Item | Status |
|---|---|
| Real-runtime proof once, by hand (R1.7) | proposed |
| A new `workers` profile uses D1 and memory storage (R2.2) | proposed |
| vinext flags: no caching, no images, no prerender (R3.1) | proposed |
| Demo API key for the video (R4.4) | proposed |
