---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Companies, own profile

Follows `requirements.md`. Becomes approved when you commit it.

## 1. Facts from the code that shape the design

- `companies.save` reads the form as text (`RawProfile` in `domain.ts`) and `checkOwner` finds the company by `accountId`. The new strip reads in the same way, so what it returns can be put back into the form without changes.
- A step's input schema drops fields it does not name, so each new step lists everything the next one needs.
- `domain.ts` of the companies feature already exists, and an edit to it would need a line in the change plan. The new schemas go in a new file, `own.ts`, so `domain.ts` does not change.
- A step file may export only steps (R09). The empty form values and the schemas live in `own.ts`.
- The phone numbers are stored as `,a,b,` and the form wants `a, b`. The vehicle numbers are stored as numbers and the form sends text.

## 2. Layout

New files:

```
src/features/companies/
  own.ts                                       OwnViewSchema, EMPTY_VALUES, helpers that turn records into form text
  own.test.ts
  steps/db/companies.findOwn.ts (+ test)
  steps/db/companies.loadOwnDetails.ts (+ test)
  steps/pure/companies.presentOwn.ts (+ test)
  strips/companies.mine.strip.ts
  strips/companies.mine.strip.test.ts
```

Existing files edited (listed in the change plan): `form.ts`, `form.test.ts`, `page.tsx`, `index.ts`, `ui/CompanyEditor.tsx`, `ui/CompanyForm/CompanyForm.tsx`, `ui/CompanyForm/CompanyForm.stories.tsx`.

## 3. Steps

| Step | Class | Input to output | Errors |
|---|---|---|---|
| `db.companies.findOwn` | db | `{ accountId }` to `{ company or null }` | `network`, `unexpected` |
| `db.companies.loadOwnDetails` | db | `{ company or null }` to `{ company or null, vehicles, services }`. With no company it returns empty lists and reads nothing | `network`, `unexpected` |
| `pure.companies.presentOwn` | pure | the above to `{ exists, editable, tag, values }` | none |

- `findOwn` uses `findBy("accountId", ...)` and takes the first record, as `checkOwner` does.
- `presentOwn` writes the phones as `a, b`, a missing text as `""`, numbers as text, and the services with their lists as they are.
- `editable` is false for a company whose status is `suspended` or `no_account`, which are the two statuses `checkOwner` refuses.
- `presentOwn` never copies the account id, the source fields or the `source` marker.

## 4. Strip

| Strip | Steps in order | End states |
|---|---|---|
| `companies.mine` | `findOwn`, `loadOwnDetails`, `presentOwn` | success: the view (also for no company). user error: none. internal: database failure |

- Budget: reads `companies`, `vehicles`, `services`. It writes nothing and invalidates nothing.
- Routing: `network` is retried twice on the two db steps, and everything else aborts.

## 5. Form and page

- `form.ts` exports `rowsFor(count, minimum, maximum)`, the defaults (`VEHICLE_ROWS = 3`, `SERVICE_ROWS = 2`), the limits (20 and 10), and `rawProfileOf` reads `vehicleRows` and `serviceRows` from the form, falling back to the defaults and cutting to the limits.
- `CompanyForm` takes `values` (the form values) and `editable`. It shows `rowsFor(values.vehicles.length, 3, 20)` vehicle rows with their defaults, and the same for services. It sends the two row counts as hidden fields.
- Defaults are set with `defaultValue` and `defaultChecked`, so the form works without scripts. The form is keyed by the company, so a save that returns new data does not leave stale values.
- `MyCompanyPage` runs `companies.mine` for a signed-in account. It shows the tag and the form, or the tag and the note for a company that cannot be changed, or a blank form when none exists. A visitor sees the sign-in prompt and no strip runs.
- A failed `companies.mine` shows the toast from the strip result, and no form.

## 6. Tests

- Each step has a unit test on the memory and sqlite database where it reads.
- The strip test covers: no company, a verified company with vehicles and services, a pending company, a suspended company and one not on the platform (not editable), another account's company is never returned, and a database failure.
- A round trip test: the values from `companies.mine` go through `companies.save` unchanged, and the stored company is the same after.
- `form.test.ts` gets cases for the row counts: missing, bad, too high, and a count that matches the rows sent.
- The stories show: a blank form, a filled form, many rows, a company that cannot be changed.

## 7. Cleanup

- Remove the `loadAllCompanies` and `arrangeCompanies` lines from `index.ts`. `grep` for the two names must find no file outside the feature.
