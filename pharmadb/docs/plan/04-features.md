---
created: 2026-12-03
updated: 2026-12-03
status: draft
---

# Feature Map: NAFDAC / Ghana FDA Product Check API

Status `draft`. Follows `03-domain.md`. Each strip: trigger, receiver, end states (ok / user error / internal error), reads, writes.

## Features and strips

### F1 `products` (new feature)

| Strip | Trigger | Receiver | Reads | Writes |
|---|---|---|---|---|
| `lookup-by-regno` | `GET /v1/products/{country}/{regNo}` | API client | `products` | usage |
| `search-products` | `GET /v1/search?q=&country=&category=` | API client, check page | `products`, `product_tokens`, `aliases` | usage |
| `index-product` | After any product write | Internal | `products` | `product_tokens` |

End states: ok, `not_found` (valid answer), `validation` (empty or too long `q`), internal.

### F2 `scraping` (new feature)

| Strip | Trigger | Receiver | Reads | Writes |
|---|---|---|---|---|
| `scrape-nafdac` | Cron (6 h), backup path | Internal | Greenbook, `scrape_runs` | `products`, `scrape_runs` |
| `ingest-ghana` | `POST /ingest/ghana` (ingest key) | GitHub Actions job | | `products`, `scrape_runs` |
| `check-updates` | Cron, after each scrape | Internal | `products` | `product_changes`, status changes |
| `trigger-if-due` | Secret path from UptimeRobot | UptimeRobot | `scrape_runs` | runs the strips above |

**Schema mirroring.** The scraper stores every source column in `raw`, and maps known columns to fields. A column it does not know stays in `raw` and is listed in the run's `error` note as "unmapped column: X". A column that disappears is also noted. No row is dropped for a missing or new column. Known NAFDAC columns: Product Name, Active Ingredients, Product Category, Product Category ID, Synonym, NRN, Form, ROA, Strengths, Applicant Name, Approval Date, Status. Ghana columns are unknown until the site loads; they are read live on the first run.

### F3 `rates` (new feature)

| Strip | Trigger | Receiver | Reads | Writes |
|---|---|---|---|---|
| `refresh-rates` | Daily cron | Internal | Rates feed | `rates` |
| `convert-price` | Inside plan and billing answers | API, pages | `rates` | |

### F4 `check-page` (new feature)

One page: a search box, results as cards, "found" and "not found" wording from `03-domain.md`, source link and `tlsVerified` note on each card. Reads F1 only.

### From the skeleton (reuse, no change)

`accounts`, `api-keys`, `billing`, `usage`, `profile`.

## Search that forgives mistakes

1. **Clean:** lower-case, remove accents and extra spaces.
2. **Common names:** swap each word through `aliases` (and match the `synonym` column).
3. **Candidates:** cut the query into 3-letter pieces, look each up in `product_tokens`, keep products that share enough pieces. This finds `paracetmol` for `paracetamol`.
4. **Rank:** score each candidate by edit distance on name, synonym and ingredients. Exact reg number match always first. Return the top 20 with a `matchedOn` field and a `score`.
5. **Reg numbers:** ignore dashes, spaces and case (`a4-1234` = `A4 1234`).

Limit: a very short query (under 3 letters) only matches by prefix.

## Releases

| Release | What | Demo |
|---|---|---|
| R1 (first slice) | F1 on seeded demo data, local only. Search with spelling mistakes works | `pnpm dev`, search `paracetmol` |
| R2 | F2 NAFDAC scrape from fixtures, then live. Update check | Records appear with source link |
| R3 | Deploy on Cloudflare. D1 adapter. Cron. Ghana ingest from Actions | Live URL |
| R4 | F3 rates. F4 page polish. Keys, billing, usage wired in | Paid key, USD with NGN/GHS |

Deadline is Dec 4, 2:00 PM PT. R1 and R3 are the minimum to show. R2 live scrape and R4 are cut first if time runs out.

## Skeleton parts needed

| Release | Parts | Coverage file |
|---|---|---|
| R1 | Database (memory/sqlite), logger, error model, validation, API conventions | `docs/coverage/nafdac-fda-api.md` |
| R2 | Scheduler, HTTP reader (new port), fixtures | same |
| R3 | D1 adapter (new), Workers adapter | same |
| R4 | Billing, plans, metering, rate limits, API keys portal | same |

## Open

1. Is the order R1, R2, R3, R4 right, with R2 live scrape and R4 as the first cuts?
2. Next step: fill in the coverage file (63 rows), then the first spec (R1).
