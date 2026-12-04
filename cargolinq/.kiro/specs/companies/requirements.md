---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Companies

## Introduction

This spec adds the `companies` feature: a list of logistics companies, a page for one company, a way for a company to edit its own profile, and seed data for the demo. It follows `docs/plan/03-domain.md` and `docs/plan/04-features.md` (release 1).

Search and the AI filter step are a separate spec (`search`). Verification, claiming, jobs and scraping come after the contest.

### Terms

- **Verified company**: a company with an account and an approved check. Release 1 only has seed rows with this status.
- **No-account company**: a company listed from outside sources. It shows contact details and a source link only.
- **Cargo type**: one of `drugs`, `food`, `tyres`, `general`.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: Data

**User Story:** As a shipper, I want each company to say what it moves and with what, so that I can judge it.

#### Acceptance Criteria

1. THE feature SHALL own three collections: `companies`, `vehicles` and `services`, with the fields in `03-domain.md`.
2. A company's `status` SHALL be one of `verified`, `pending`, `no_account`, `suspended`.
3. A vehicle SHALL have a type, a capacity in kg above zero, and optionally a volume and a refrigerated flag.
4. A service SHALL list at least one cargo type, from `drugs`, `food`, `tyres`, `general` **(proposed)**, and at least one region.
5. Regions SHALL be the 16 regions of Ghana **(proposed)**.
6. A price rule SHALL be free text of at most 300 characters **(proposed)**. It is shown and never used for sorting.
7. A `no_account` company SHALL have a source link, a source name and a fetch date, and SHALL NOT have a price rule, a vehicle or a service.
8. Seed rows SHALL be marked `source: seed`.

### Requirement 2: List

**User Story:** As a shipper, I want to see the companies in one list, so that I can compare them.

#### Acceptance Criteria

1. `companies.list` SHALL return 20 companies per page **(proposed)**, with a cursor for the next page and a total count.
2. THE list SHALL show verified companies first, then the others, each group by name.
3. A `suspended` company SHALL NOT appear in the list.
4. Each item SHALL show the name, city, region, cargo types, vehicle types, and a tag: "Verified" or "No account". A `pending` company shows "Pending".
5. A `no_account` item SHALL show "details unknown" in place of cargo and vehicle types.
6. THE list SHALL be readable without signing in.
7. A bad cursor or page size SHALL return a `validation` error.

### Requirement 3: One company

**User Story:** As a shipper, I want one page per company, so that I can see its details and contact it.

#### Acceptance Criteria

1. `companies.get` SHALL return one company with its vehicles and services.
2. A `no_account` company SHALL return its contact details, its source link and its fetch date, and no price rule.
3. A company that does not exist, or is `suspended`, SHALL return `not_found`.
4. THE page SHALL be readable without signing in.

### Requirement 4: Edit a profile

**User Story:** As a company, I want to edit my own profile, vehicles and services, so that shippers see correct details.

#### Acceptance Criteria

1. `companies.save` SHALL need a signed-in account.
2. Only the account that owns a company SHALL change it. Any other account SHALL get `forbidden`.
3. A `no_account` company SHALL never be changed by a shipper. The strip SHALL return `forbidden`.
4. THE strip SHALL NOT let a company change its own `status`. Only an admin does that, after the contest.
5. A bad field SHALL return a `validation` error that names the field.
6. Vehicles and services SHALL be saved together with the company, so a failed save leaves nothing half-written.

### Requirement 5: Seed

**User Story:** As a developer, I want demo data, so that the list works offline and in a demo.

#### Acceptance Criteria

1. `seed.load` SHALL add 12 Ghana companies **(proposed)**: 8 verified and 4 no-account.
2. THE seed SHALL cover all four cargo types, at least five regions, and at least three vehicle types.
3. Running the seed twice SHALL not add duplicates.
4. THE seed SHALL refuse to run in `prod`, as the skeleton's other seeds do.
5. The 4 no-account rows SHALL have example source links and a fetch date, and SHALL be marked `source: seed`.

### Requirement 6: Skeleton rules

**User Story:** As a maintainer, I want the feature to follow the skeleton, so that it passes the checks.

#### Acceptance Criteria

1. THE feature SHALL live in `src/features/companies/`, with a `feature.json`, a public `index.ts`, and a `testing.ts`.
2. Every strip SHALL return a `Result` and SHALL have a test for success, a user error and an internal error.
3. Every step SHALL follow the change plan and the catalog.
4. THE feature SHALL be switchable off through `feature.json`.
5. Pages SHALL work on a phone first.
6. THE UI SHALL only show what the API returns. It SHALL hold no company data of its own.

### Out of scope

Search, the AI filter step, verification, claiming, jobs, tracking, scraping, photos and reviews.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | Three collections, status values as in the domain doc | confirmed |
| 2 | Cargo types `drugs`, `food`, `tyres`, `general` | confirmed |
| 3 | The 16 regions of Ghana | confirmed |
| 4 | Price rule is free text up to 300 characters | confirmed |
| 5 | 20 per page, verified first | confirmed |
| 6 | Seed: 12 companies, 8 verified and 4 no-account | confirmed |
| 7 | A company cannot change its own status | confirmed |
