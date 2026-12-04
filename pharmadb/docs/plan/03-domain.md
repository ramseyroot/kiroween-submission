---
created: 2026-12-03
updated: 2026-12-04
change: 2026-12-03 added synonym, categoryId, roa, raw, searchText, product_tokens, aliases
status: draft
---

# Domain Model: NAFDAC / Ghana FDA Product Check API

Status `draft`. Follows `02-architecture.md`. The database port stores flat records (text, number, true/false, null). So lists are stored as one text field, and no field holds an object.

## 1. Entities

### `products` (owned by the scrapers; read by everyone)

| Field | Type | Notes |
|---|---|---|
| `id` | text | `<country>-<regNo>` lower case, for example `ng-a4-1234` |
| `country` | text, indexed | `NG` or `GH` |
| `regNo` | text, unique with country | NAFDAC reg. no. or Ghana permit no. Lower-cased for search |
| `name` | text, indexed | Product name |
| `category` | text, indexed | food, drug, cosmetic, device, other |
| `ingredients` | text, optional | Comma list |
| `form` | text, optional | Tablet, syrup, and so on |
| `strength` | text, optional | |
| `applicant` | text, optional | Company |
| `approvedOn` | text, optional | Date, ISO |
| `expiresOn` | text, optional | Date, ISO |
| `status` | text | `active`, `expired`, `withdrawn`, `unknown` |
| `source` | text | `nafdac`, `ghana-fda`, `demo` |
| `sourceUrl` | text | Link back to the register |
| `fetchedAt` | text | When the scraper read it |
| `tlsVerified` | true/false | False for every Ghana record |
| `hash` | text | Hash of the fields above; used to find changes |
| `synonym` | text, optional | Mirrors Greenbook "Synonym" (common or brand name) |
| `categoryId` | text, optional | Mirrors "Product Category ID" |
| `roa` | text, optional | Route of administration, mirrors "ROA" |
| `raw` | text | The whole source row as JSON text, every column as read. Nothing is lost if a column is not mapped |
| `searchText` | text, indexed | Lower-cased, accents removed: name, synonym, ingredients, applicant |

### `product_tokens` (owned by the scrapers; used by search)

`productId`, `token` (indexed). Each token is a 3-letter piece of the name, synonym or ingredients (for example `par`, `ara`, `rac`). Rebuilt whenever a product changes. Search uses it to find spelling mistakes.

### `aliases` (owned by us; small list)

`term` (indexed), `sameAs`. Links common names, for example `acetaminophen` = `paracetamol`. Starts with a short hand-made list.

### `product_changes` (owned by the update check)

`productId`, `kind` (`new`, `changed`, `status`, `gone`), `field` (optional), `before` (optional), `after` (optional), `seenAt`. Never edited after it is written.

### `scrape_runs` (owned by each scraper)

`source`, `startedAt`, `finishedAt` (optional), `outcome` (`ok`, `partial`, `failed`), `seen`, `added`, `changed`, `error` (optional text). The 6-hour timer reads the latest `ok` row to decide "due".

### `rates` (owned by the rates job)

`id` = date, `usdToNgn`, `usdToGhs` (numbers), `fetchedAt`, `source`.

### From the skeleton (unchanged)

`accounts`, `api-keys`, `billing`, `usage`. A key belongs to one account. Usage rows belong to a key.

## 2. Who may read or change

| Record | Read | Write |
|---|---|---|
| `products`, `product_changes` | Any valid API key. The check page reads without a key at a low limit | NAFDAC scraper. Ghana scraper (ingest key only) |
| `scrape_runs` | Account owner (status page) | Scrapers |
| `rates` | Any valid API key | Rates job |
| Keys, usage, billing | Their account only | The skeleton features |

Ingest key (`INGEST_KEY`) can write `source=ghana-fda` records and nothing else.

## 3. Lifecycles

- **Product `status`:** `active` -> `expired` (past `expiresOn`) or `withdrawn` (source says so). `expired` -> `active` (renewed). A product missing from two runs in a row becomes `unknown` and a `gone` change is written. It is never deleted.
- **NAFDAC (from 2026-12-03, spec nafdac-scrape):** the register copy lives in six `nafdac_*` tables that mirror Greenbook field for field. A product the recheck no longer finds gets `missing_since` and is kept. This replaces "two missed runs" for NAFDAC, because a fill run does not see the whole register. `status` in the index maps Greenbook's text: Active is active, Ongoing Renewal is unknown; the text itself stays in the copy.
- **Ghana FDA (from 2026-12-04, spec ghana-scrape):** the register copy lives in two tables, `ghana_products` (record id `product_uuid`) and `ghana_clients` (record id `client_id`), with the register's own field names. The row `id` of this register is the client id, so it is not stored. The order of the register is not repeatable, so the fill is done only when the copy holds as many products as the register lists. A product the recheck no longer finds gets `missing_since` and is kept. `Valid` and `<n> months to expiry` are active. Every record has `tls_verified` false. The index entry links to the register's search page, because there is no page per product.
- **Scrape run:** started -> `ok` | `partial` | `failed`. A `failed` run changes no product.
- **Plan:** free -> paid, per the billing feature.

## 4. Rules that must hold

1. `country` + `regNo` is unique. A scrape of an existing product updates it. It never adds a duplicate.
2. Every product has `source`, `sourceUrl` and `fetchedAt`. A record without them is rejected.
3. Every Ghana record has `tlsVerified=false`. Every API answer shows that flag.
4. A `demo` record is never mixed into `prod` data.
5. A failed or partial run never removes or blanks a product.
6. API answers say "found in register" or "not found". They never say "safe" or "fake". Not found only means not in our copy. (No medical advice.)
7. Prices and billing are USD. NGN and GHS values are shown as converted, with the rate date.

## 5. Outside data and provenance

| Data | From | Kept |
|---|---|---|
| Products NG | `greenbook.nafdac.gov.ng` | `source`, `sourceUrl`, `fetchedAt`, `hash` |
| Products GH | `verifypermit.fdaghana.gov.gh` | Same, plus `tlsVerified=false` |
| Rates | Free rates feed | `source`, `fetchedAt` |

## Open

1. Is "never say safe or fake" (rule 6) right for you?
2. Is "gone after two missed runs" right? Proposed: yes, because one bad scrape should not hide products.
