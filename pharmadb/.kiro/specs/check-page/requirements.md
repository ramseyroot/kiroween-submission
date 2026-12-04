---
created: 2026-12-03
updated: 2026-12-03
---

# Requirements Document: Product Check Website (feature F4)

## Introduction

A public website on the live Worker where a person checks a product: pick a country (Nigeria or Ghana), type a name, a brand, an ingredient or a registration number, and see the register entries. It reads only what the API returns. It adds no data and no rules of its own.

It is feature F4 of `docs/plan/04-features.md`, on top of the `products` feature. This is the page of the production app, not a demo page. It does not cover: the real scrape (R2), rates (R4), accounts in the page, a mobile app, and the production deployment (a separate `prod` Worker and database, see "Before this is production" below).

**Time:** the Kiroween deadline is Dec 4, 2026, 2:00 PM PT. The page is built for the long run and shipped first on the existing staging deploy (the `workers` profile).

### Before this is production

The page does not make the app production by itself. These are open and are named here so they are not forgotten:

1. **Real data.** Until R2 runs, every product is demo data. The site says so on each card and in the notice (requirement 1.11).
2. **A production deploy.** The live Worker uses the `workers` profile: fake payments, a public demo login and a database with demo rows. It stays as staging. Production gets its own Worker and its own D1 database (the data separation rule), a `prod` profile that uses D1, no seed and no demo account.
3. **Security hardening, legal text and backups.** The coverage file lists them as deferred, with the trigger "before real users". This spec does not do them.

### Terms

- **Check page**: the home page `/` with the search box and the results.
- **Public search**: `GET /api/v1/public/search`, the same search as `/api/v1/search`, open without an API key and limited by IP address.

### Proposed defaults

Values marked **(proposed)** become decisions when you confirm them in the last section.

---

## Requirements

### Requirement 1: Check page

**User Story:** As a shopper or a pharmacist, I want to type what is on the label and see if it is in the register, so that I can decide what to check next.

#### Acceptance Criteria

1. THE home page `/` SHALL be the check page, with the site name, a country choice (`NG`, `GH`, one at a time, Nigeria first), one search box and a search button.
2. A search box SHALL accept a product name, a brand name, an ingredient or a registration number, with spelling mistakes (the API already handles them).
3. THE page SHALL show up to 20 result cards, each with: name, brand (synonym), registration number, category, status, company, expiry date, a link to the source register, and the form and strength when present.
4. A product with `status` other than `active` SHALL show its status in words and a colour that is not only colour (`expired`, `withdrawn`, `unknown`).
5. A product with `source: "demo"` SHALL show a "Demo data" label. A product with `tlsVerified: false` SHALL show "The source site's certificate could not be verified."
6. A search with no result SHALL show the API's `not found` wording and nothing else. THE page SHALL NOT say a product is safe, genuine or fake.
7. THE page SHALL show a loading state, an empty state before the first search, and a plain error message for: a missing country, a too long query, too many requests (429), and a server error.
8. THE address SHALL hold the search (`/?country=GH&q=panadol`), so a result can be shared and the browser back button works. **(proposed)**
9. THE page SHALL show four example searches that fill the box (`paracetmol`, `acetaminophen`, `panadol`, `A4-1001`). **(proposed)**
10. THE page SHALL work on a phone first: one column, tap targets of at least 44 px, no sideways scroll at 360 px width.
11. WHEN any shown product has `source: "demo"`, THE page SHALL show one notice above the results: "Some entries are demo data and are not from the register." The notice SHALL not appear when no result is demo data.

### Requirement 2: Public search endpoint

**User Story:** As the owner, I want the page to work without sharing an API key.

#### Acceptance Criteria

1. `GET /api/v1/public/search?q=&country=&category=` SHALL run the same strip as `/api/v1/search`, with no key.
2. IT SHALL be limited per IP address by the API pipeline (20 requests a minute) and answer 429 with a retry time beyond that.
3. IT SHALL be read-only. `GET /api/v1/search` and the product lookup SHALL keep needing an API key.
4. IT SHALL not be counted in an account's usage.

### Requirement 3: Site shell

**User Story:** As a visitor, I want the site to look like one product.

#### Acceptance Criteria

1. EVERY page SHALL share a header with the site name and links: Check, API keys, Usage. **(proposed)**
2. EVERY page SHALL share a footer: "Information comes from copies of the NAFDAC (Nigeria) and Ghana FDA registers. It is not medical advice. Check with the regulator." The footer SHALL NOT say anything about demo data, because the site is the production app and its data will be real. Demo data is marked on each product (requirement 1.5) and by a notice above the results (requirement 1.11).
3. THE shell SHALL set the page title, the viewport and a readable colour contrast (at least 4.5 to 1 for text).
4. THE old example profile page SHALL no longer be the home page. The `profile` feature SHALL be switched off, not deleted.
5. EVERY page SHALL show "Made with Kiro" in the footer, as a link to https://kiro.dev that opens in a new tab with `rel="noopener noreferrer"`. IT SHALL be readable at 360 px width and at the contrast of requirement 3.3. `README.md` SHALL say the app was made with Kiro, and name the specs, hooks and checks that were used. **(proposed)**

### Requirement 4: Limits of the page

#### Acceptance Criteria

1. THE page SHALL hold no product data, no wording about safety, and no ranking of its own. It shows the API's fields and its `message`.
2. THE page SHALL not need an API key in the browser.
3. THE page code SHALL keep its decisions (the address of a search, the labels, the error texts) in plain functions with unit tests.
4. `pnpm check` SHALL pass, and the live site SHALL show the page after a deploy.

## Confirmed decisions

| Item | Status |
|---|---|
| Search in the address (R1.8) | proposed |
| Four example searches (R1.9) | proposed |
| Header links Check, API keys, Usage (R3.1) | proposed |
| Public endpoint limited to 20 requests a minute per IP (R2.2) | proposed |
| `profile` feature switched off to free `/` (R3.4) | proposed |
| "Made with Kiro" link in every footer, and a README section (R3.5) | proposed |
| Demo notice only when demo data is shown, and no demo wording in the footer (R3.2, R1.11) | proposed |
