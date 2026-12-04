---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Companies, own profile

## Introduction

The profile form of the companies feature starts blank, so a company that edits its profile must retype everything, and saving replaces what was stored. This spec adds a strip that reads the signed-in company, fills the form with it, and removes a limit on the number of vehicle and service rows. It also removes two exports of the companies feature that nothing uses.

It follows `.kiro/specs/companies/` (requirements 3 and 4, design 4 to 6). It changes no other behaviour of that feature.

### Terms

- **Own company**: the company whose `accountId` is the signed-in account. One account owns at most one company.
- **Form values**: the text of the form fields, the same shape `companies.save` receives (`RawProfile`).

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: Read the own company

**User Story:** As a company, I want to see my saved profile in the form, so that I change only what is wrong.

#### Acceptance Criteria

1. `companies.mine` SHALL take `{ accountId }` from the session and SHALL return `{ exists, editable, tag, values }`.
2. WHEN the account has no company, THE strip SHALL return `exists: false`, `editable: true`, no tag, and empty form values.
3. WHEN the account has a company, `values` SHALL hold its name, phones as one text separated by commas, email, address, city, region, its vehicles with numbers as text, and its services.
4. A missing email or address SHALL be an empty text, and a missing volume SHALL be an empty text.
5. THE tag SHALL be "Verified", "Pending", "No account" or "Suspended", as in the list.
6. WHEN the company is suspended or is not on the platform, THE strip SHALL return `editable: false`, because `companies.save` refuses to change it.
7. THE strip SHALL NOT return the account id, the source marker, or any other field the form does not use.
8. A database failure SHALL give a generic message with the stripId, as in the other strips.

### Requirement 2: The page and the form

**User Story:** As a company, I want the page to show my status and my profile, so that I know where I stand.

#### Acceptance Criteria

1. `/company` SHALL show the status tag of the company when it exists.
2. WHEN the company is editable, THE form SHALL start filled in with `values`: text fields, the region, the vehicle rows, the cargo type boxes and the region choices of each service.
3. WHEN the company is not editable, THE page SHALL show the tag and a note ("This company cannot be changed here.") and SHALL NOT show the form.
4. WHEN the account has no company, THE form SHALL start blank, as now.
5. THE page SHALL stay phone first, and the UI SHALL only show what the strip returns.
6. A visitor SHALL still see the sign-in prompt and no strip SHALL run for them.

### Requirement 3: Rows for everything that is saved

**User Story:** As a company with many vehicles, I want every vehicle in the form, so that saving does not drop any.

#### Acceptance Criteria

1. THE form SHALL show one vehicle row more than the company has, with at least 3 rows and at most 20 **(proposed)**.
2. THE form SHALL show one service row more than the company has, with at least 2 rows and at most 10 **(proposed)**.
3. THE form SHALL send the number of rows it shows, and `form.ts` SHALL read that many rows. A missing or bad count SHALL fall back to 3 vehicle rows and 2 service rows, and a count above the limits SHALL be cut to them.
4. A row left empty SHALL be skipped, as now.
5. Saving SHALL still replace the vehicles and services with what the form holds, and SHALL still never change the status.

### Requirement 4: Remove the unused exports

**User Story:** As a maintainer, I want no export that nothing uses, so that the public surface stays small.

#### Acceptance Criteria

1. THE companies `index.ts` SHALL no longer export `loadAllCompanies` and `arrangeCompanies`.
2. `companies.list` SHALL keep working, because it uses both steps inside the feature.
3. NO file outside the feature SHALL import either name.

### Requirement 5: Skeleton rules

**User Story:** As a maintainer, I want the change to follow the skeleton, so that it passes the checks.

#### Acceptance Criteria

1. Every new step SHALL be listed in the change plan before it is written, and every strip SHALL have a test for success, a user error case (a company that cannot be changed) and an internal error.
2. No existing step or strip SHALL change its input, output or permissions.
3. Conformance, typecheck and the tests of the companies feature SHALL pass after each task.

### Out of scope

Deleting a company, changing the status, photos, and a page for an admin to edit another company.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | A strip `companies.mine` returns the form values, the tag and an `editable` flag | confirmed |
| 2 | A company that cannot be changed sees its tag and a note, and no form | confirmed |
| 3 | One row more than stored, at least 3 and 2, at most 20 and 10 | confirmed |
| 4 | The row counts travel in the form | confirmed |
| 5 | The two unused exports are removed | confirmed |
