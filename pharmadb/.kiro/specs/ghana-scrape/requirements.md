---
created: 2026-12-03
updated: 2026-12-03
---

# Requirements Document: Ghana FDA register copy (release R2, feature F2b)

## Introduction

PharmaDB keeps its own copy of the Ghana FDA product register (https://verifypermit.fdaghana.gov.gh/publicsearch). The copy is stored in tables that mirror the register's own fields one to one, so no field is lost. Search keeps working from the existing `products` index, which is filled from the copy.

Ghana FDA and NAFDAC never share a table. NAFDAC's copy is the `nafdac_*` tables (spec `nafdac-scrape`). This spec adds `ghana_*` tables, and changes no `nafdac_*` table.

**Facts found on 2026-12-03** (user agent `PharmaDB-research/0.1`, certificate checks off for this host only, as you decided):
- The table is a server-side DataTables endpoint, `GET https://verifypermit.fdaghana.gov.gh/publicsearch`. It needs the headers `X-Requested-With: XMLHttpRequest` and `Accept: application/json`, and the table's own seven column definitions. Without them the site answers an HTML page or "Server Error".
- It holds 12,695 products. 500 rows a page took about 4.4 seconds and about 1 MB.
- Each row has 57 fields. Sampled values: product fields (`product_uuid`, `product_id`, `registration_number`, `product_name`, `generic_name`, `strength`, `classification`, `active_ingredient`, `dosage_form_indication`, `product_category`, `product_sub_category`, `registration_type`, `status`, `registration_date`, `expiry_date`, `manufacturer`, `country_origin`, `comments`, `created_at`, `updated_at` and others) and the client's fields (`client_name`, addresses, phone, email, `tin`, GPS fields and others).
- The row's `id` is the client's id. In 100 sampled rows it always equals `client_id`. The product's own ids are `product_uuid` and `product_id` (text like `FDAP2412060076`).
- A registration number lookup works as a column search on `registration_number` (`FDA/DA 08-001` gave 1 row). The global search box does not cover it.
- Sorting by `expiry_date` and by `registration_number` works. Sorting by `registration_number` does not give the same order twice: two reads of the first 100 rows differed in order. Sorting by `created_at`, `updated_at` and `id` gave a server error or a wrong order.
- Statuses in the first 100 rows: `Valid` (38) and `3 months to expiry` (62). Other values exist and are unseen.
- Some values are wrong at the source, for example an expiry date of `22027-10-01`.
- The details button of a row carries only `data-id` (the `product_uuid`). There is no page per product to link to.

### Terms

- **Copy:** the `ghana_*` tables.
- **Index:** the existing `products` and `product_tokens` collections that search reads.
- **Run:** one start of the Ghana scraper. It runs the three jobs in order.

## Requirements

### 1. Tables that mirror the register

1.1 Two collections hold the copy: `ghana_products` and `ghana_clients`.
1.2 `ghana_products` keeps every product field the register sends, under the register's own name and type, except the row `id` and the six client-only fields below. The record id is `product_uuid`.
1.3 `ghana_clients` keeps every client field the register sends: `client_id`, `client_ref_uuid`, `client_ref_number`, `client_name`, `postal_address`, `sim_contact`, `telephone_number`, `email`, `dep_bg`, `tin`, `post_addr_*`, `bus_addr*`, `landmark`, `ghpost_gps_loc_addr`, `google_loc_addr`. The record id is `client_id`. The row `id` is not stored, because it repeats `client_id`. If a row ever has `id` different from `client_id`, the run reports it and stores both ids.
1.4 `ghana_products` keeps `client_id` as the link to `ghana_clients`.
1.5 Not stored: `DT_RowIndex` (the row number on screen) and `action` (HTML for a button). The `data-id` in `action` is the `product_uuid`, which is already stored.
1.6 Text is stored as the register sends it, including wrong dates. Cleaning happens only when the index is built.
1.7 A field the register adds later is reported in the run log by name. The run still saves the known fields. The new field is then added to the table as an optional field.
1.8 Our own fields are kept apart from the register's: `hash`, `fetched_at`, `checked_at`, `missing_since`, and `tls_verified` (always false for this register).

### 2. The three jobs

2.1 **Fill.** Pages through the register in a fixed order, 100 rows a page, and saves its place after each page, until every product is in. Because the register's order is not repeatable (see facts), the fill is finished only when the copy holds `recordsTotal` different `product_uuid` values, not when the pages run out. A pass that ends short starts again in the opposite direction, and a pass that still ends short finds the missing ones by searching each letter of the product name.
2.2 **New items.** The register has no usable newest-first sort. So this job reads the register sorted by `expiry_date` descending, first page only, and by the total: when `recordsTotal` is higher than the copy holds, it runs a fill pass. This is cheap, and it is a stop gap. A product with an early expiry date and a late arrival is found only by the fill pass.
2.3 **Recheck.** Takes up to 200 stored products whose `expiry_date` is before today (or whose status says expired), oldest check first, and looks each one up by `registration_number`. A changed row is saved. A number the register no longer returns is marked `missing_since` with the run date and is never deleted. A lookup returning more than one row keeps the row with the same `product_uuid`.
2.4 A run has a write budget. The Cloudflare free plan allows 100,000 writes a day for the whole database. NAFDAC and Ghana FDA each get 40,000 a day, with 20,000 left for the app. A job stops when its register's budget for the UTC day is spent, and logs that.
2.5 A failed page request stops that job and changes nothing that page would have changed. The next run tries again.
2.6 Requests are polite: one at a time, a 5-second pause, 100 rows a page, user agent `PharmaDB/1.0 (+<SITE_URL>)`, one page per job per run.
2.7 Each run writes one `scrape_runs` record with source `ghana-fda`, in the same shape as NAFDAC's.

### 3. Certificate checks

3.1 Certificate checks are off for `verifypermit.fdaghana.gov.gh` and for no other host. This was your decision on 2026-12-03, because the site's certificate has expired.
3.2 The reader adapter refuses to skip the check for any other host, and the Ghana profile allows only this host and the Cloudflare API.
3.3 Every `ghana_products` row and every index entry from this register carries `tls_verified` false (`tlsVerified` false in the index). The page already shows "Source certificate not verified" for these.
3.4 Risk, stated once: someone on the network path could change the data we read. The label on each record is the mitigation.

### 4. The index

4.1 Every saved `ghana_products` row is saved into the index through the existing `products.save` strip, unchanged: `country: "GH"`, `regNo: registration_number`, `name: product_name`, `synonym: generic_name`, `ingredients: active_ingredient`, `form: dosage_form_indication`, `applicant` the client's name, `approvedOn: registration_date`, `expiresOn: expiry_date`, `category` from `product_category`, `source: "ghana-fda"`, `tlsVerified: false`.
4.2 The index entry's `sourceUrl` is `https://verifypermit.fdaghana.gov.gh/publicsearch`, because the register has no page per product.
4.3 The index entry's `raw` field holds only a pointer: `{"table":"ghana_products","id":"<product_uuid>"}`.
4.4 Status: `Valid` and `<n> months to expiry` map to active. A status with "expir" and no "to expiry" maps to expired. A status with "withdraw", "suspend", "cancel" or "revok" maps to withdrawn. Anything else is unknown. The register's own text stays in the copy.
4.5 A date that is not a real date (such as `22027-10-01`) is kept in the copy and left out of the index entry.
4.6 A row that did not change (same content hash) is not written again, in the copy or in the index.
4.7 Search, lookup and the page work as today. Results for GH and NG never mix.

### 5. Where it runs

5.1 `pnpm scrape:ghana` runs the three jobs once, with a new profile `scraper-ghana`. It writes to the live D1 database over the D1 HTTP API with the same three secrets as NAFDAC.
5.2 A second GitHub Actions workflow runs it every hour, 100 rows a page, 5-second pause, one page per job, offset 30 minutes from NAFDAC's. Both workflows share one concurrency group so they never write at the same time.
5.3 Offline, tests run against recorded pages (fixtures) and need no network.

### 6. Checks

6.1 `pnpm check` passes.
6.2 Tests on fixtures: fill resumes from its place; a repeated page with a changed order adds no duplicates; fill is not finished until the distinct count equals the total; recheck finds a changed product and marks a missing one; an unknown field is reported; an unchanged row writes nothing; the budget stops a job; the reader refuses to skip certificate checks for another host.
6.3 One live run on the deployed database. Record the counts in `progress.md`. Search for a real Ghana product on the live page.
