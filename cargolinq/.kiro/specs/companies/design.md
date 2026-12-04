---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Companies

Follows `requirements.md`. Becomes approved when you commit it.

## 1. Facts from the code that shape the design

- The database port lists records by id only, with a cursor. It has no sorting and no filter other than `findBy` on an indexed field. So the list strips load all records and sort in code. This is fine for a few hundred companies. If the data grows, the plan is an indexed query then.
- The port stores plain values only. Lists (cargo types, regions) are stored as one text value, `,tyres,food,`, and read back in a pure function.
- A step passes everything the next step needs in its output, because a generic step cannot carry data through a strip.
- A schema file may hold schemas; a step file may export only steps (R09). So schemas, collections and constants live in `domain.ts`.

## 2. Layout

```
src/features/companies/
  feature.json  feature.ts  index.ts  testing.ts
  domain.ts          collections, schemas, cargo types, regions
  seed.ts            the 12 demo companies
  steps/db/          companies.loadAll  companies.find  companies.loadDetails  companies.checkOwner  companies.saveAll
  steps/pure/        companies.arrange  companies.present  companies.parseSave
  strips/            companies.list  companies.get  companies.save
  api.ts             the two GET endpoints, built on createApiHandler
  actions.ts         the Server Action for the profile form
  page.tsx           list page and detail page
  ui/                CompanyCard, CompanyDetail, CompanyForm (with stories)
```

## 3. Collections

| Collection | Fields |
|---|---|
| `companies` | name, nameKey (unique, lowercase), status (indexed), phones, email, address, city, region, accountId (indexed, empty for no-account), sourceUrl, sourceName, fetchedAt, source (`seed` or empty) |
| `vehicles` | companyId (indexed), type, capacityKg, volumeM3 (optional), refrigerated |
| `services` | companyId (indexed), cargoTypes, regions, priceRule |

- `phones` is one text value, numbers separated by commas.
- Optional fields use the port's optional flag. An empty `accountId` is the empty string.
- `domain.ts` also exports `CARGO_TYPES` (`drugs`, `food`, `tyres`, `general`) and `REGIONS` (the 16 regions of Ghana).

## 4. Steps

| Step | Class | Input to output | Errors |
|---|---|---|---|
| `db.companies.loadAll` | db | page options to all companies (loops `list`, capped at 1000) | `unexpected` |
| `pure.companies.arrange` | pure | all companies, cursor, size to a page of cards and a total | `validation` |
| `db.companies.find` | db | id to one company | `not_found` |
| `db.companies.loadDetails` | db | company to company, vehicles, services | `unexpected` |
| `pure.companies.present` | pure | company, vehicles, services to the public view | none |
| `pure.companies.parseSave` | pure | form values to a checked profile | `validation` |
| `db.companies.checkOwner` | db | principal, profile to the existing company or none | `forbidden` |
| `db.companies.saveAll` | db | profile, owner to saved company (one batch) | `conflict`, `unexpected` |

- `arrange` drops `suspended`, sorts verified first and then by `nameKey`, cuts 20 per page, and builds cards. A `no_account` card has `details: "unknown"`.
- The cursor is the page's start position as text. A bad cursor or page size is a `validation` error.
- `present` hides the price rule and any vehicle or service of a `no_account` company.
- `checkOwner` reads the account id from the principal, never from the request. A `no_account` company, or one owned by another account, returns `forbidden`.
- `saveAll` writes the company, replaces its vehicles and services, and runs in one batch. A taken `nameKey` is a `conflict`.
- Permissions are listed per step and match the strip budgets.

## 5. Strips

| Strip | Steps in order | End states |
|---|---|---|
| `companies.list` | `loadAll`, `arrange` | success: a page. user error: bad cursor. internal: database failure |
| `companies.get` | `find`, `loadDetails`, `present` | success: the view. user error: not found, or suspended. internal: database failure |
| `companies.save` | `parseSave`, `checkOwner`, `saveAll` | success: the saved company. user error: bad field, not the owner, name taken. internal: database failure |

- `companies.get` treats a `suspended` company as `not_found`.
- The first save by an account creates its company, with status `pending`. One company per account.
- A company cannot set its own `status`. `parseSave` has no status field.

## 6. API and pages

- `GET /api/v1/companies?cursor=&limit=` and `GET /api/v1/companies/:id`: public, through `createApiHandler`, rate limited, with the usual error body.
- Pages: `/companies` (list), `/companies/[id]` (detail), `/company` (own profile form, signed in).
- Route stubs go in `feature.json`, so removing the feature removes them.
- Pages read through the API strips and hold no company data of their own.
- Phone first: one column, cards full width, the tag as a labelled chip, large tap targets.

## 7. Seed

- `seed.ts` holds the 12 companies: 8 verified, 4 no-account.
- It covers all four cargo types, six regions and four vehicle types.
- The seed hook runs through one batch. It skips any company whose `nameKey` exists, so a second run adds nothing.
- It refuses to run in `prod`, as the other seeds do.
- All rows have `source: seed`. The no-account rows carry an example source link and a fetch date.

## 8. Tests

- Each step has a unit test. Each strip has a test for success, a user error and an internal error, on the memory and the sqlite database.
- `arrange` tests: order, paging, bad cursor, suspended hidden, no-account tag.
- `present` tests: no-account hides price and details.
- `checkOwner` tests: owner, other account, no-account company, anonymous.
- Seed test: runs twice, 12 rows, none in `prod`.
- UI stories for the card, the detail and the form.

## 9. Skeleton wiring

- `src/app/features.ts` gets one line for `companiesFeature`.
- The feature uses the `Principal` type from `src/lib/principal.ts`. It needs no other feature. The pages get the principal from `src/app/session.ts`, as the other pages do.
