---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Search by company name

## Introduction

This spec adds a fifth filter to the `search` feature: the company name. A shipper types part of a name and sees the companies whose name contains it. It changes the `search` spec only where it names the four filters. It follows `.kiro/specs/search/`.

### Terms

- **Name filter**: a line of text. A company matches when its name contains the text, ignoring upper and lower case.
- **Filters**: cargo type, vehicle type, minimum capacity in kg, region served, and now the name.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section. The user approved the defaults in the table of the proposal on 2026-12-04.

---

## Requirements

### Requirement 1: The name filter

**User Story:** As a shipper, I want to type a company's name, so that I can find a company I already know without setting the other filters.

#### Acceptance Criteria

1. `search.run` SHALL take an optional `name` filter next to the four existing filters.
2. A company SHALL match WHEN its name contains the filter text, ignoring upper and lower case.
3. THE filter text SHALL be trimmed. Inner runs of spaces SHALL stay as typed **(proposed)**.
4. An empty or blank name SHALL mean "any" and SHALL match every company.
5. THE name filter SHALL apply to every company status that search shows, including `no_account`. A `no_account` company still has a known name, so it SHALL NOT match every name.
6. THE name filter SHALL combine with the other filters. A company SHALL appear only WHEN it matches all the filters that are set.
7. THE order SHALL not change: verified first, then by name, 20 per page, with a total count. A `suspended` company SHALL NOT appear.
8. A name of more than 100 characters SHALL return a `validation` error that names the field `name` **(proposed)**.
9. Matching SHALL NOT forgive spelling mistakes and SHALL NOT match word by word. Both are out of scope.

### Requirement 2: Where the filter is available

**User Story:** As a shipper, I want the name box in the same places as the other filters, so that it feels like one search.

#### Acceptance Criteria

1. THE filter form on the search page SHALL have a text box labelled "Company name", shown before the other filters.
2. THE search page address SHALL carry the filter as `?name=<text>`, so a search can be shared and the back button works.
3. THE API SHALL accept `name` on `GET /api/v1/search` and SHALL check it the same way as the other query values.
4. THE result SHALL return the name filter in `filters`, so the screen can show it again. WHEN no name is set it SHALL be `null`.
5. THE page SHALL show the name filter in the list of chosen filters, and the shipper SHALL be able to clear it.
6. THE page SHALL work on a phone first, and SHALL show only what the strip or the API returns.
7. WHEN no company matches, THE page SHALL show the same empty state as for the other filters.

### Requirement 3: The AI box

**User Story:** As the owner, I want the model kept away from company names, so that it cannot be asked to find or rank a company.

#### Acceptance Criteria

1. THE model SHALL NOT set the name filter **(proposed)**. The prompt SHALL NOT list `name` as a filter the model may return.
2. WHEN the model's reply contains a `name` value, THE parser SHALL drop it, and the AI search SHALL run with `name` set to `null`.
3. THE result of an AI search SHALL let the shipper add a name by hand, as with the other filters, and search again.
4. THE prompt-injection test of the `search` spec SHALL still pass. A typed text that asks for a company name SHALL return filters only.

### Requirement 4: Saved searches

**User Story:** As a shipper, I want my searches kept as before.

#### Acceptance Criteria

1. A saved search SHALL keep the name filter with the other filters, in its `filters` JSON text **(proposed)**.
2. THE typed AI text SHALL still NOT be saved.
3. A saved search made before this change has no `name`. It SHALL still be read, and its name SHALL count as `null`.

### Requirement 5: Tests and skeleton rules

**User Story:** As a maintainer, I want the change to pass the checks.

#### Acceptance Criteria

1. THE change SHALL stay inside `src/features/search/`, plus `docs/ui-contract.md`, the stories of the changed components, and one line in `src/features/site/page.tsx` that lists the endpoint's parameters for the docs page. (Changed 2026-12-04: the design found that line.)
2. THE constants and schemas SHALL stay inside the feature. THE `companies` feature SHALL NOT be changed (rule R42).
3. EACH changed step SHALL keep its tests for success, a user error and an internal error, and SHALL gain a test for the name filter.
4. THE tests SHALL cover: a partial name, a name in other letter case, a name with spaces around it, a name that matches nothing, a `no_account` company, a name combined with another filter, a name of 101 characters, and a model reply that holds a name.
5. EACH changed component SHALL keep one story per end state, and the filter form SHALL have a story with a name set.
6. `pnpm check` SHALL pass.

### Out of scope

Matching that forgives spelling or matches word by word, searching by phone number or city, ranking by how well the name matches, and a name field for the AI box.

---

## Decisions

| # | Topic | Status |
|---|---|---|
| 1 | Name contains the typed text, ignoring letter case | confirmed |
| 2 | Trimmed. Empty means "any" | confirmed |
| 3 | At most 100 characters, otherwise a `validation` error naming `name` | confirmed |
| 4 | Combines with the other filters. All set filters must match | confirmed |
| 5 | Order unchanged: verified first, then by name | confirmed |
| 6 | Shown in the form, the page address and the API | confirmed |
| 7 | The AI box does not set the name | confirmed |
| 8 | Only the `search` feature changes, plus the UI contract and stories | confirmed |
| 9 | No account (`no_account`) companies are matched by name like the others | confirmed |
| 10 | The name is saved in the saved search's `filters`. Older rows read as `null` | confirmed |
