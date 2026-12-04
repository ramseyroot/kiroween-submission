---
created: 2026-12-03
updated: 2026-12-03
amended: 2026-12-03 requirement 3.6, country required in search (user)
---

# Requirements Document: Products Search (Release R1)

## Introduction

Release R1 of `docs/plan/04-features.md`: the `products` feature, on seeded demo data, local only. A caller can look up a product by registration number and search by name with spelling mistakes and common names. It uses the domain in `docs/plan/03-domain.md`.

It does not cover: scraping, Cloudflare, D1, rates, the check page, billing wiring. Those are R2 to R4.

### Terms

- **Product**: one register entry, as in `03-domain.md`.
- **Token**: a 3-letter piece of a name, used to find near spellings.
- **Alias**: a pair of names for the same thing (`acetaminophen` = `paracetamol`).

### Proposed defaults

Values marked **(proposed)** become decisions when you confirm them in the last section.

---

## Requirements

### Requirement 1: Product records and demo data

**User Story:** As a developer, I want products stored with their source, so that every answer can be traced.

#### Acceptance Criteria

1. THE `products` feature SHALL live in `src/features/products/` with a `feature.json`, and SHALL import no other feature.
2. A product SHALL have the fields in `03-domain.md` section 1, including `raw`, `synonym`, `categoryId`, `roa`, `searchText`.
3. A product without `source`, `sourceUrl` or `fetchedAt` SHALL be rejected with a `validation` error.
4. `country` + `regNo` SHALL be unique. Saving the same pair again SHALL update the record.
5. A seed command SHALL load at least 30 demo products, 15 per country, all with `source=demo`. It SHALL refuse to run in `prod`. **(proposed: 30)**
6. THE demo set SHALL include a product with a brand name (synonym) and an active ingredient that has an alias.

### Requirement 2: Lookup by registration number

**User Story:** As a developer, I want to check one number, so that I can confirm a product.

#### Acceptance Criteria

1. `GET /v1/products/{country}/{regNo}` SHALL return the product with `result: "found"`.
2. Case, dashes and spaces in `regNo` SHALL not matter.
3. A number that is not stored SHALL return status 200 with `result: "not_found"` and the wording in `03-domain.md` rule 6. It SHALL never say "safe" or "fake".
4. An unknown `country` SHALL return a `validation` error naming the allowed values (`NG`, `GH`).
5. Every answer SHALL carry `source`, `sourceUrl`, `fetchedAt` and `tlsVerified`.

### Requirement 3: Search that forgives mistakes

**User Story:** As a user, I want to find a product when I misspell it or use a common name.

#### Acceptance Criteria

1. `GET /v1/search?q=` SHALL return up to 20 products ordered by score, each with `score` and `matchedOn` (`regNo`, `name`, `synonym`, `ingredients`, `alias`).
2. THE query SHALL be lower-cased, with accents and extra spaces removed.
3. A query SHALL match a product when it is one or two typing mistakes away from the name, synonym or an ingredient (for example `paracetmol`). **(proposed: up to 2 edits for words of 6 letters or more, 1 edit for shorter words)**
4. A query SHALL match through the alias list (`acetaminophen` finds `paracetamol` products).
5. A query that equals a registration number (ignoring case, dashes and spaces) SHALL return that product first.
6. `country` (`NG` or `GH`) SHALL be required. Nigeria and Ghana are separate registers, so one search never returns products of both. A search without a country SHALL return a `validation` error naming the allowed values. The filter `category` SHALL be optional and narrow the results.
7. A query under 3 letters SHALL match by prefix only. An empty query or one over 100 characters SHALL return a `validation` error.
8. A search with no match SHALL return an empty list, not an error.
9. Search tokens SHALL be rebuilt whenever a product is saved, so a new product is searchable at once.
10. Search SHALL give the same results on the memory and SQLite database adapters.

### Requirement 4: Platform behaviour

#### Acceptance Criteria

1. Both routes SHALL need a valid API key, SHALL be counted in usage, and SHALL follow the rate limits of the skeleton's pipeline.
2. Errors SHALL follow the skeleton's error model and status mapping. No error SHALL be returned as a value in output.
3. The whole feature SHALL run offline with `APP_ENV=local`, and its tests SHALL pass with the network blocked.
4. Switching the feature off (`pnpm feature disable products`) SHALL leave the rest of the app building.

## Confirmed decisions

| Item | Status |
|---|---|
| 30 demo products (R1.5) | proposed |
| Edit distance rule (R3.3) | proposed |
| Keys required on both routes (R4.1) | proposed |
