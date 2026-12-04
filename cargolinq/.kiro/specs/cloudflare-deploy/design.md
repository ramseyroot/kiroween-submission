---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Cloudflare deploy

Follows `requirements.md`. It copies the products API's commit `50826e3` (task 2 of its `cloudflare-deploy` spec) and its build setup, and changes only the names.

## 1. What is copied

| From the products API | To CargoLinQ | Change |
|---|---|---|
| `src/adapters/database/d1/` (index, types, errors, double, test) | same path | none. `d1-http.ts` (for its scraper) is not copied |
| `src/app/cloudflare-env.ts` | same path | none |
| `vite.config.ts` | same path | none |
| `cloudflare.config.ts` | same path | worker `cargolinq`, database `cargolinq-db`, `APP_NAME` `cargolinq`, plus `APP_SEED` `1` |
| The `d1` parts of `registry.ts`, `profiles.ts`, `compose.ts`, `runtime.ts` and their tests | same paths | the `workers` profile also sets `llm: "canned"`, because CargoLinQ has the `llm` port |
| `vinext`, `@vinext/cloudflare`, `@cloudflare/vite-plugin`, `cf` and their lock entries | `package.json`, `pnpm-lock.yaml` | the same versions |

## 2. Install

The network install failed on this host before, so the packages are taken from the products API's install: its lockfile entries for the new packages, then `pnpm install --offline`. If the store misses a package, the install runs online once.

## 3. Deploy

1. `npx cf auth whoami` must show the account. The login is the owner's. It expires, and then `npx cf auth login` is needed.
2. `pnpm deploy:vinext` builds and uploads the Worker and creates the D1 database from the binding.
3. The first request runs the migrations and the seeds.

## 4. Checks after the deploy

- `GET /companies` shows the list. `GET /companies/seed-c09` shows a company that is not on the platform.
- `GET /api/v1/search?cargo=tyres` answers 200 with cards.
- `POST /api/v1/search/ai` without a sign-in answers 401.
- Sign in with the demo account on `/login`, then try "tyres to Kumasi" in the AI box.
