---
created: 2026-12-03
updated: 2026-12-03
---

# Requirements Document: NAFDAC register copy (release R2, feature F2)

## Introduction

PharmaDB keeps its own copy of the NAFDAC Greenbook (https://greenbook.nafdac.gov.ng/). The copy is stored in tables that mirror Greenbook's own fields one to one, so no field is lost. Search keeps working from the existing `products` index, which is filled from the copy.

Ghana FDA is a separate spec. Its site has not loaded yet, so its fields are unknown. It gets its own `ghana_*` tables, shaped after its own fields. NAFDAC and Ghana FDA never share a table.

**Facts found on 2026-12-03** (one page request each, user agent `PharmaDB-research/0.1`):
- Greenbook's table is a server-side DataTables endpoint at `https://greenbook.nafdac.gov.ng/` (header `X-Requested-With: XMLHttpRequest`). It holds 9,143 products.
- It accepts 500 rows a page. One page takes about 4.5 seconds and is about 0.9 MB.
- It sorts newest first by `product_id`, `created_at` and `updated_at`, and by `approval_date`. Sorting by `approval_date` misses late entries: item 13127 was added on 2026-12-03 with a 2017 approval date.
- A search by registration number (`search[value]=A6-0457`) returns that one product.
- The register's `status` and `expiry_date` can disagree. `A6-0457` says "Active" with expiry 2022-10-07.

### Terms

- **Copy:** the `nafdac_*` tables.
- **Index:** the existing `products` and `product_tokens` collections that search reads.
- **Run:** one start of the scraper. It runs the three jobs in order.

## Requirements

### 1. Tables that mirror Greenbook

1.1 Six collections hold the copy: `nafdac_products`, `nafdac_ingredients`, `nafdac_forms`, `nafdac_routes`, `nafdac_applicants`, `nafdac_categories`. Each is one of the linked objects inside a Greenbook row.
1.2 Each field keeps Greenbook's name and type. Two changes are forced by the database port, and only these: the column `NAFDAC` is stored as `nafdac` (names must start with a lower case letter), and a source `id` is the record id (`id` is reserved).
1.3 `nafdac_products` keeps every product field: `product_id`, `product_name`, `nafdac`, `strength`, `form_id`, `route_id`, `ingredient_id`, `applicant_id`, `manufacturer_id`, `product_category_id`, `marketing_category_id`, `country_id`, `approval_date`, `expiry_date`, `status`, `product_description`, `pack_size`, `composition`, `atc`, `biosimilar`, `smpc`, `created_at`, `updated_at`, `deleted_at`.
1.4 The linked tables keep their fields: ingredients (`ingredient_name`, `synonym`, timestamps), forms, routes and categories (`name`, timestamps), applicants (`name`, `address`, timestamps). Timestamps are `created_at`, `updated_at`, `deleted_at`.
1.5 Not stored: `DT_RowIndex` (the row number on screen) and the joined copies `category_name`, `ingredient_name`, `synonym`, `form_name`, `applicant_name`, `route_name` at the top level. They repeat the linked tables.
1.6 Text is stored as Greenbook sends it, including `#` and `*` marks and HTML entities such as `&#039;`. Cleaning happens only when the index is built.
1.7 A field Greenbook adds later is reported in the run log by name. The run still saves the known fields. The new field is then added to the table as an optional field (the port allows that).
1.8 Our own `createdAt` and `updatedAt` (when PharmaDB saved the row) are kept apart from Greenbook's `created_at` and `updated_at`.

### 2. The three jobs

2.1 **Fill.** Pages through Greenbook sorted by `product_id` ascending, 500 rows a page, and saves its place after each page. Each run continues from there, until every product is in. New products get higher ids, so they land at the end and the place stays valid.
2.2 **New items.** Pages sorted by `product_id` descending, and stops at the first page whose lowest id is one we already hold.
2.3 **Recheck.** (a) Pages sorted by `updated_at` descending, and stops at the first row not newer than the newest `updated_at` we hold. This catches renewals and edits anywhere in the register. (b) Then takes up to 200 stored products whose `expiry_date` is before today, oldest check first, and looks each one up by its number. A changed row is saved. A number Greenbook no longer returns is marked in the copy as `missing_since` with the run date and is never deleted.
2.4 A run has a write budget. It stops a job when the budget is spent and logs that. The default budget is 80,000 row writes a run, under the Cloudflare free plan's 100,000 a day.
2.5 A failed page request stops that job and changes nothing that page would have changed. The next run tries again.
2.6 Requests are polite: one at a time, a 2-second pause between pages, user agent `PharmaDB/1.0 (+<SITE_URL>)`.
2.7 Each run writes one `scrape_runs` record: start, end, source, per job the pages read, rows saved, rows unchanged, new fields seen, and any error.

### 3. The index

3.1 Every saved `nafdac_products` row is saved into the index through the existing `products.save` strip, unchanged. The index entry's `sourceUrl` is `https://greenbook.nafdac.gov.ng/products/details/<product_id>`.
3.2 The index entry's `raw` field holds only a pointer: `{"table":"nafdac_products","id":"<product_id>"}`. The data lives in the copy.
3.3 A row that did not change (same content hash) is not written again, in the copy or in the index.
3.4 Search, lookup and the page work as today. Their answers say "found in register" or "not found", never safe or fake.

### 4. Where it runs

4.1 The scraper is a Node script, `pnpm scrape`, that runs the three jobs once. It uses the same strips as the app.
4.2 It writes to the live D1 database over Cloudflare's D1 HTTP API, with an API token limited to D1 edit on this one account. The token is a secret, never in code or logs.
4.3 It is started every 6 hours by a scheduler. The default is a GitHub Actions workflow (needs a GitHub repository with three secrets). The other choice is a job on your own machine.
4.4 Offline, `pnpm scrape` runs against recorded Greenbook pages (fixtures) and the local database, so the tests need no network.

### 5. Checks

5.1 `pnpm check` passes.
5.2 Tests on fixtures: fill resumes from its place; new items stop at a known id; recheck finds a renewed product and marks a missing one; an unknown field is reported and the known fields are saved; an unchanged row writes nothing; the budget stops a job.
5.3 One live run on the deployed database. Record the counts in `progress.md`. Search for a real product on the live page.
