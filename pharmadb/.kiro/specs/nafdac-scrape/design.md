---
created: 2026-12-03
updated: 2026-12-03
---

# Design: NAFDAC register copy (R2)

Implements `requirements.md`. The catalog (`docs/generated/catalog.md`) was read.

## 1. Why the scraper does not run in the Worker

The architecture (`docs/plan/02-architecture.md`) put the NAFDAC scrape in the Worker's 6-hour cron. On the free plan that does not fit:
- One Worker start may make about 50 D1 queries. Saving one product through `products.save` takes several, so one start saves fewer than 10 products.
- One start has 10 ms of CPU. Reading a 0.9 MB page alone can take longer.

So the scraper runs in Node (GitHub Actions or your machine) and writes to D1 over the D1 HTTP API. There it has no query cap per start and no CPU cap. The Ghana scrape was already planned for GitHub Actions, so both scrapers end up in one place. The architecture doc is updated in task 6.

## 2. Parts

```
pnpm scrape
  -> runtime with profile "scraper" (database: d1 over HTTP, register reader: fetch)
  -> jobs.ts: fill, newItems, recheck   (plain loop over strips, like the seed)
       strip nafdac.fetchPage   api.nafdac.fetchPage -> pure.nafdac.splitRows
       strip nafdac.store       db.nafdac.store
       strip products.save      (reused, unchanged) for each changed product
       strip nafdac.state       db.nafdac.readState / db.nafdac.writeState
       strip nafdac.listExpired db.nafdac.listExpired
       strip nafdac.markMissing db.nafdac.markMissing
       strip nafdac.logRun      db.nafdac.logRun
```

All of it lives in the `products` feature, because it calls `products.save` and features may not import each other.

## 3. Tables

Record id is the source id as text. Field types follow what Greenbook sent in 50 sampled rows: ids are numbers, `form_id` is text (Greenbook sends it as text), dates and timestamps are text. Fields seen only as null (`country_id`, `biosimilar`, `deleted_at`, `applicant.address`) are optional text or number as below.

| Collection | Fields |
|---|---|
| `nafdac_products` | `product_id` number, `product_name` string, `nafdac` string indexed, `strength` string?, `form_id` string?, `route_id` number?, `ingredient_id` number?, `applicant_id` number?, `manufacturer_id` number?, `product_category_id` number?, `marketing_category_id` number?, `country_id` number?, `approval_date` string?, `expiry_date` string?, `status` string?, `product_description` string?, `pack_size` string?, `composition` string?, `atc` string?, `biosimilar` string?, `smpc` string?, `created_at` string?, `updated_at` string?, `deleted_at` string?. Our own: `hash` string, `fetched_at` string, `checked_at` string?, `missing_since` string? |
| `nafdac_ingredients` | `ingredient_id` number, `ingredient_name` string, `synonym` string?, `created_at`, `updated_at`, `deleted_at` string? |
| `nafdac_forms`, `nafdac_routes`, `nafdac_categories` | `name` string, `created_at`, `updated_at`, `deleted_at` string? |
| `nafdac_applicants` | `name` string, `address` string?, `created_at`, `updated_at`, `deleted_at` string? |
| `scrape_state` | `job` string, `value` string (fill place, highest `product_id`, newest `updated_at`) |
| `scrape_runs` | `source`, `startedAt`, `endedAt`, `summary` (JSON of the counts), `error` string? |

Our own fields (`hash`, `fetched_at`, `checked_at`, `missing_since`) are snake case like the source, so they read as one table. They are named so none clashes with a Greenbook field today. If Greenbook ever adds one with the same name, the run log reports it (requirement 1.7).

## 4. Steps

| Step | Class | In | Out | Permissions |
|---|---|---|---|---|
| `api.nafdac.fetchPage` | api | `{ order: "product_id"\|"updated_at", dir, start, length, search? }` | `{ total, rows: unknown[] }` | reader port, host greenbook.nafdac.gov.ng |
| `pure.nafdac.splitRows` | pure | `{ total, rows }` | `{ total, products[], ingredients[], forms[], routes[], applicants[], categories[], unknownFields[] }` | none |
| `db.nafdac.store` | db | the split rows | `{ changed: ProductInput[], unchanged, written }` | r/w the six `nafdac_*` tables |
| `db.nafdac.readState` | db | `{ job }` | `{ job, value }` | r `scrape_state` |
| `db.nafdac.writeState` | db | `{ job, value }` | same | w `scrape_state` |
| `db.nafdac.listExpired` | db | `{ today, limit, cursor? }` | `{ items: {id, nafdac}[], nextCursor }` | r `nafdac_products` |
| `db.nafdac.markMissing` | db | `{ id, date }` | `{ id }` | w `nafdac_products` |
| `db.nafdac.logRun` | db | run summary | same | w `scrape_runs` |

`db.nafdac.store` builds each `ProductInput` for the index: `country: "NG"`, `regNo: nafdac`, `name: product_name` with `#` and `*` removed, `synonym` and `ingredients` from the ingredient, `form`, `roa` from the route, `applicant`, `approvedOn`, `expiresOn`, `status` mapped (`Active` -> active, anything with "expir" -> expired, "withdraw"/"suspend"/"cancel" -> withdrawn, else unknown), `category` from the category name (`Drugs` -> drug, others mapped, else other), `source: "nafdac"`, `tlsVerified: true`, `raw` as the pointer. The register's own status text is kept as written in the copy.

`listExpired` uses `list` (ordered by id, 200 a page) and filters by date in the step, because the port has no range query. 9,143 rows are 46 reads. It returns the ones with the oldest `checked_at` first, up to `limit`.

## 5. New port: register reader

`src/ports/reader.ts`: `getJson(url, { headers, allowInsecureTls? }) -> Result<unknown>`. Adapters: `fetch` (Node fetch, timeout 60 s, errors as `network`) and `fixture` (reads recorded responses from `src/features/products/fixtures/greenbook/*.json`, chosen by the query). The step checks the host against the profile's allowed hosts. `allowInsecureTls` is for Ghana later and is refused for any other host.

## 6. D1 over HTTP

The existing `d1` database adapter takes a `D1Like` binding. A new file, `src/adapters/database/d1/d1-http.ts`, makes a `D1Like` that sends each prepared statement and each batch to `POST /accounts/{account}/d1/database/{db}/query`. The adapter itself does not change. It passes the same database contract tests through the `d1-double` stand-in today, and the HTTP form is checked once live in task 6.

A new profile `scraper`: database `d1`, logger `console`, reader `fetch`, allowed host `greenbook.nafdac.gov.ng`. Settings: `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_D1_TOKEN` (secret), `SCRAPE_WRITE_BUDGET` (default 80000), `SITE_URL`.

## 7. Write budget

Writes per new product: about 1 copy row, 1 index row and about 44 search pieces (measured live), so about 46. Linked tables add a few hundred rows in total. 80,000 writes is about 1,700 products a day. A run every 6 hours would pass the daily 100,000 on the free plan, so the budget is per day: the run reads today's total from `scrape_runs` and stops at 80,000 for the UTC day. The fill takes about 6 days. The Workers Paid plan ($5 a month) raises the limit to 50 million writes a month and the fill takes one run.

## 8. Risks

- Greenbook may block or slow us. The pause, one request at a time and a clear user agent keep the load low: a fill run is about 19 page requests a day.
- The D1 HTTP API has its own rate limit. The adapter waits and retries on 429, three times.
- Search pieces per product could be cut to save writes. Not done here.
- The rule "unknown after two missed runs" from the domain doc is replaced for NAFDAC by `missing_since` from the recheck, because a fill run does not see the whole register at once.
