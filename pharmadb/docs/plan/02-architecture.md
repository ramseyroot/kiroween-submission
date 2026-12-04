---
created: 2026-12-03
updated: 2026-12-04
status: draft
---

# Architecture: NAFDAC / Ghana FDA Product Check API

Status `draft`. Follows `01-brief.md`. Becomes approved when you commit it.

## 1. Parts

| Part | Job | Runs on |
|---|---|---|
| App (API + check page) | Search, check, keys, billing, usage | Cloudflare Worker |
| NAFDAC scraper | Read Greenbook, save the copy and the index (three jobs: fill, new items, recheck) | GitHub Actions, every 6 h, `pnpm scrape` over the D1 HTTP API (changed 2026-12-03, spec nafdac-scrape: the free Worker plan allows about 50 D1 queries and 10 ms CPU per start) |
| Update check | Find new or changed records | Part of the NAFDAC scraper (new items by product_id, changes by updated_at) |
| Ghana scraper | Read Ghana FDA, save the copy and the index (three jobs: fill, new items, recheck) | GitHub Actions, every hour at :47, `pnpm scrape:ghana` over the D1 HTTP API, 100 rows a page, 5 s pause (changed 2026-12-04, spec ghana-scrape: it writes to D1 directly, like the NAFDAC scraper, so there is no ingest route) |
| Backup trigger | Not needed: GitHub Actions runs the schedule | - |
| Rates job | Fetch USD to NGN/GHS rates daily | Worker cron trigger |

The Ghana scraper is outside the Worker because only it turns TLS checks off (decision 5).

## 2. Adapters per profile

| Port | `local` | `dev` | `prod` |
|---|---|---|---|
| Database | Existing local adapter | Cloudflare D1 (dev) | Cloudflare D1 (prod) |
| Scheduler | Manual trigger | Cron Triggers | Cron Triggers |
| Source reader (new port) | Recorded fixtures | Live | Live |
| Rates (new port) | Fixed table | Live feed | Live feed |
| Payments | Fake | Provider test mode | Live |
| Logger | Pretty | JSON | JSON |

`Source reader` and `Rates` are new ports. Each gets a fake adapter first, so everything runs offline.

## 3. Data each part owns

| Part | Writes | Reads |
|---|---|---|
| NAFDAC scraper | `nafdac_*` copy tables, `products` and `product_tokens` (index), `scrape_state`, `scrape_runs` | Greenbook |
| Ghana scraper | `products` (through the ingest API), `scrape_runs` | Ghana FDA |
| Update check | `product_changes` | `products` |
| Rates job | `rates` | Rates feed |
| API | `usage` and billing tables | `products`, `rates` |

Ingest API: `POST /ingest/ghana`, one secret key (`INGEST_KEY`), accepts only records marked `source=ghana`. Records are saved as `tls_verified=false`.

## 4. Hosting

- Cloudflare Workers hold app, cron and D1. The Next.js app needs an adapter for Workers. **Check this first.** If it fails, the fallback is: API as a plain Worker, check page as static files.
- GitHub Actions holds both scrapers. Secrets: `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_D1_TOKEN`. The Ghana job skips the certificate check for verifypermit.fdaghana.gov.gh only (profile `scraper-ghana`, reader `fetch-ghana`).
- UptimeRobot (free) pings the secret path. Path is in the secret `TRIGGER_PATH`.

## 5. External services

| Service | Test option |
|---|---|
| NAFDAC Greenbook | Recorded fixtures |
| Ghana FDA | Recorded fixtures, live site has an expired certificate |
| Rates feed | Fixed table |
| Payments | Provider test mode |

## 6. Offline local setup

`pnpm dev` runs with `APP_ENV=local`, fixtures for both registers, a fixed rates table, and seeded demo products from both countries (marked `source=demo`). No network.

## 7. Risks

1. The Next.js adapter for Workers may not work. Time is short (deadline Dec 4, 2:00 PM PT).
2. Greenbook may change its data request. Fixtures protect tests, not the live scrape.
3. Both sites may block scraping. We rate-limit and keep the last good data.

## Open

1. Is D1 OK for the database? Proposed: yes.
2. Which rates feed? Proposed: a free one with no key.

## Spike result: Next.js on Cloudflare Workers (2026-12-03)

Tried in a scratch copy of the repo at commit `660afdc`. The repo itself was not changed.

| Step | Result |
|---|---|
| `vinext check` | 100% compatible: 4 of 4 imports, zod, App Router, 7 pages, 4 route handlers |
| `vinext init --platform=cloudflare` with no caching and no image optimizer | Worked. Adds `vite.config.ts`, `cloudflare.config.ts` and 4 scripts. Needs `workerd: true` in `allowBuilds` |
| `vite build` | Built in about 1 second. All 5 API routes are in the Worker, including `/api/v1/products/:country/:regNo` and `/api/v1/search` |
| `vite preview` (runs in workerd, Cloudflare's local runtime) | The Worker starts and our code runs. The API answers with our own error body |

**What stops the API from working there today:**

1. `APP_ENV` is not set. The Worker needs it as a variable. Error: "APP_ENV is not set".
2. Every profile in `src/config/profiles.ts` uses the `sqlite` database adapter. It imports `node:sqlite`, which Workers do not have. A D1 adapter is needed. This is task R3.
3. Every profile uses the `fs` storage adapter, which needs the file system. Workers need `memory` (the app stores no files) or R2.

**Decision for R3:** add a `workers` profile with a D1 database adapter, the memory storage adapter, and `APP_ENV` from a Worker variable. No change is needed to the features. Conclusion: Next.js runs on Workers through vinext. The database adapter is the real work.
