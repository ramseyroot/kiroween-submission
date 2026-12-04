---
created: 2026-12-03
updated: 2026-12-04
---

# Design: Ghana FDA register copy (R2b)

Implements `requirements.md`. The catalog (`docs/generated/catalog.md`) was read. It follows `nafdac-scrape/design.md`. This file lists only what differs.

## 1. Parts

```
pnpm scrape:ghana
  -> runtime with profile "scraper-ghana" (database: d1 over HTTP, register reader: fetch, insecure TLS for one host)
  -> ghana-jobs.ts: fill, newItems, recheck
       strip ghana.fetchPage   api.ghana.fetchPage -> pure.ghana.splitRows
       strip ghana.store       db.ghana.store
       strip ghana.readState / ghana.writeState   db.ghana.readState / db.ghana.writeState
       strip ghana.countDistinct   db.ghana.countProducts
       strip ghana.listExpired     db.ghana.listExpired
       strip ghana.markChecked     db.ghana.markChecked
       strip ghana.logRun          db.ghana.logRun
       strip ghana.dayWrites       db.ghana.dayWrites
       strip products.save         (reused, unchanged)
```

Everything lives in the `products` feature, as for NAFDAC, because it calls `products.save`. Ghana's schema goes in a new file `ghana-domain.ts`, so `domain.ts` does not change. Nothing from `nafdac.*` is reused or widened. The steps are alike, but their input and output differ (Ghana has two tables, not six), so they are new narrow steps (rule R32, R39).

## 2. The request

The reader sends the table's seven column definitions as the site's own page does:

| # | data | name | searchable |
|---|---|---|---|
| 0 | `DT_RowIndex` | `DT_RowIndex` | no |
| 1 | `client_name` | `tbl_client_details.client_name` | yes |
| 2 | `product_name` | `product_name` | yes |
| 3 | `product_category` | `product_category` | yes |
| 4 | `expiry_date` | `expiry_date` | yes |
| 5 | `status` | `tbl_products_details.status` | yes |
| 6 | `action` | `action` | no |

Extra columns for `registration_number` work for a lookup (a column search with the number as the value). The fetch step builds the query string from `{ order, dir, start, length, search?, regNo? }`. Headers: `X-Requested-With: XMLHttpRequest`, `Accept: application/json`, user agent `PharmaDB/1.0 (+<SITE_URL>)`.

## 3. Tables

Types follow 100 sampled rows. A field seen only as null is optional text.

| Collection | Fields |
|---|---|
| `ghana_products` | `product_uuid` is the record id. `product_id` string indexed, `client_id` number indexed, `dpt_id` number?, `product_category` string?, `product_sub_category` string?, `registration_number` string indexed, `application_reference_number` string?, `product_name` string, `generic_name` string?, `strength` string?, `classification` string?, `active_ingredient` string?, `dosage_form_indication` string?, `representative_company_local_agent_applicant` string?, `manufacturer` string?, `registration_date` string?, `expiry_date` string?, `registration_reference` string?, `comments` string?, `registration_type` string?, `status` string?, `country_origin` string?, `region` string?, `applicant` string?, `variation` string?, `created_at` string?, `updated_at` string?, `registerd_importers` string? (the register's own spelling), `cert_number` string?, `hrb_type` string?. Our own: `hash` string, `fetched_at` string, `checked_at` string?, `missing_since` string?, `tls_verified` boolean |
| `ghana_clients` | `client_id` is the record id. `client_ref_uuid` string?, `client_ref_number` string?, `client_name` string, `postal_address`, `sim_contact`, `telephone_number`, `email`, `dep_bg`, `tin`, `post_addr_town_city`, `post_addr_reg_state`, `post_addr_postcode`, `post_addr_distr_county`, `post_addr_country`, `bus_addr`, `bus_addr_town_city`, `bus_addr_reg_state`, `bus_addr_postcode`, `bus_addr_distr_county`, `bus_addr_country`, `landmark`, `ghpost_gps_loc_addr`, `google_loc_addr` all string? |

Task 1 reads the real field list of the first 500 rows and fails the test if the list above is out of date. Both the product row `id` and `client_id` are numbers. The shared `scrape_state` and `scrape_runs` collections are reused with new keys (`ghana.fill.place`, `ghana.fill.direction`, `ghana.fill.pass`, source `ghana-fda`).

## 4. Steps

| Step | Class | In | Out | Permissions |
|---|---|---|---|---|
| `api.ghana.fetchPage` | api | `{ order, dir, start, length, search?, regNo? }` | `{ total, rows: unknown[] }` | reader port, host verifypermit.fdaghana.gov.gh, insecure TLS |
| `pure.ghana.splitRows` | pure | `{ total, rows }` | `{ total, products[], clients[], unknownFields[], skipped, idMismatch[] }` | none |
| `db.ghana.store` | db | the split rows | `{ changed: ProductInput[], unchanged, writes, ids }` | r/w the two `ghana_*` tables |
| `db.ghana.readState`, `db.ghana.writeState` | db | job key | value | r/w `scrape_state` |
| `db.ghana.countProducts` | db | none | `{ distinct }` | r `ghana_products` |
| `db.ghana.listExpired` | db | `{ today, limit, cursor? }` | `{ items: {id, regNo}[], nextCursor }` | r `ghana_products` |
| `db.ghana.markChecked` | db | `{ id, date, missing? }` | `{ id }` | w `ghana_products` |
| `db.ghana.logRun` | db | summary | same | w `scrape_runs` |
| `db.ghana.dayWrites` | db | `{ day }` | `{ writes }` | r `scrape_runs`, source `ghana-fda` only |

`db.ghana.store` builds the `ProductInput` for the index as in requirement 4.1 to 4.5.

## 5. Fill that survives an unstable order

The register's order by `registration_number` is not repeatable, so a plain "page 1, page 2, ..." can skip a row and repeat another. Saving is by `product_uuid`, so a repeat is harmless. A skip is not. The fill therefore:

1. Walks pages 0 to N ascending by `registration_number`, saving its place.
2. At the end compares `countProducts` with `recordsTotal`. If short, walks descending.
3. If still short, searches the register by each first letter of the product name (column 2 search), 100 rows a page, and stores what is new.
4. Is done only when the distinct count equals `recordsTotal`. The result is logged with the missing count.

**Tested in task 1 (2026-12-04):** a second order key works. With `order[0]` = `registration_number` and `order[1]` = `product_name`, two reads of the first 100 rows held the same rows. Only rows that share both number and name swapped places (96 distinct numbers in 100 rows). So the fill sorts by both keys, a skip or repeat can only touch such tied rows, and steps 2 and 3 stay as the repair for those. `GHANA_ORDERS` keeps `registration_number` as the sort, and the fetch step always adds `product_name` as the second key.

## 6. The reader and certificates

`allowInsecureTls` exists on the reader port. The `fetch` adapter now refuses it for every host. It gets a list of insecure hosts at build time, set from the profile. For the `fetch` adapter this uses Node's `undici` agent with `rejectUnauthorized: false` for that one request, built per request, never process-wide (never `NODE_TLS_REJECT_UNAUTHORIZED`). The `memory` adapter mirrors the rule so contract tests cover it. A new profile `scraper-ghana` lists the insecure host. Profile rules (R-series) forbid `prod` from sharing hosts with others, so `scraper-ghana` is a separate profile, not an edit of `scraper`.

## 7. Write budget

About 46 writes per new product (1 copy row, 1 client row shared among products, 1 index row, about 44 search pieces). 40,000 a day is about 870 products a day for Ghana. The fill of 12,695 takes about 14 days on the free plan. NAFDAC, also on 40,000, takes about 10 days. The Workers Paid plan ($5 a month) removes the limit. Cutting the search pieces per product would shorten both. Neither is done here.

## 8. Risks

- **Unstable order.** Handled in section 5. If the register changes order during a pass, the pass count differs and the next pass repairs it.
- **Slow site.** A 100-row page takes about 1 second to read. 5-second pause, one request at a time.
- **Bad source data.** Wrong dates and a spelling like `registerd_importers` are kept as sent.
- **Certificate off.** Section 6 and requirement 3.
- **Shared database limit.** The two scrapers and the app share 100,000 writes a day. The 40,000 + 40,000 + 20,000 split is a proposal.
