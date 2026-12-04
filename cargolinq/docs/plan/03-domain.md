---
created: 2026-12-03
updated: 2026-12-03
status: draft
---

# Domain Model: CargoLinQ

Status `draft`. Follows `02-architecture.md`. Becomes approved when you commit it.

Accounts, API keys, plans and usage come from the skeleton and are not repeated here.

## 1. Entities

| Entity | Key fields | Owner | Built |
|---|---|---|---|
| Company | id, name, status (`verified`, `pending`, `no_account`, `suspended`), phones, email, address, city, region, accountId (empty if none), claimedAt | Its own account, or nobody | Contest |
| Listing source | companyId, sourceUrl, sourceName, fetchedAt (only for `no_account`) | The scraper | After |
| Vehicle | id, companyId, type, capacityKg, volumeM3, refrigerated | The company | Contest |
| Service | id, companyId, cargoTypes, regionsServed, priceRule | The company | Contest |
| Cargo type | `drugs`, `food`, `tyres`, `general`, more later | The platform | Contest |
| Verification | companyId, papers, status, checkedBy, checkedAt | Admin | After |
| Job | id, companyId, shipperId, cargo, from, to, status | Company and shipper | After |
| Search | id, userId, text, filters, createdAt | The shipper | Contest |

## 2. Who may read or change

- Everyone reads a company's name, contact details and tags.
- Only the owning account edits a company, vehicle or service.
- A shipper never edits a `no_account` company.
- Only an admin sets `verified`.
- A shipper sees only their own jobs and searches.

## 3. Lifecycles

- **Company:** `no_account` → claimed → `pending` → `verified`. A company can also go back to `pending` or become `suspended`.
- **Job:** `requested` → `accepted` → `picked_up` → `on_the_way` → `delivered`. It can also become `cancelled` before pickup.

## 4. Rules that always hold

- A `verified` company has an account and an approved Verification.
- A `no_account` company has a source link and a fetch date, and has no price rule.
- A Service lists at least one cargo type.
- A vehicle's capacity is above zero.
- Search filters pass the same check as manual search.
- Seed rows are marked `source: seed`.

## 5. Search rules

- Matching on cargo type and vehicle size is exact.
- Distance is by region, not by map, in the first version. A Service lists the regions it serves (for example Greater Accra, Ashanti).
- Verified companies rank before `no_account` ones. Both appear in the same list.
- A `no_account` company has no vehicles or services on file. When filters ask for a size or cargo type, it still shows, tagged "details unknown".

## 6. Data from outside sources

- Only `no_account` companies come from outside.
- Each keeps `sourceUrl`, `sourceName` and `fetchedAt`.
- Each source gets its own table that mirrors the source fields one to one. A shared search index is built from them.
