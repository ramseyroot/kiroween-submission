---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Search by company name

Follows `requirements.md`. Becomes approved when you commit it. It changes the `search` feature (`.kiro/specs/search/`) and adds no step, no strip and no collection.

## 1. Facts from the code that shape the design

- The five filters flow through one schema, `FiltersSchema` in `domain.ts`. Both strips (`search.run`, `search.ai`) and both save steps carry it. Adding `name` there reaches every step without a new step.
- `match.ts` holds the one `matches()` function that `findByFilters` and `findFromModel` both call. The name test goes there once.
- `matches()` returns `true` early for a `no_account` company, because such a company has nothing on file for cargo, vehicle or region. The name is on file, so the name test must run **before** that early return (requirement 1.5).
- The directory already holds each company's `name`, so no collection or read changes.
- `parseModelFilters` builds its filters from `filtersFromModelText` in `prompt.ts`, which spreads `NO_FILTERS` and picks four fields. `name` stays `null` there without any new code, and a `name` in the model's JSON is ignored because it is never read (requirement 3.2). The fixed prompt text lists four values and stays as it is (requirement 3.1).
- `searchRecord` in `directory.ts` saves `JSON.stringify(filters)`, so the name is saved without a change (requirement 4.1). Nothing reads saved filters back (there is no history page), so older rows need no code (requirement 4.3).
- The search page is the only place that sends the address parameters. `form.ts` reads and builds them, `page.tsx` passes them to the strip.
- Steps do not change class, input names or permissions, so rule R17 (never widen a step) is met by adding one optional-looking field to a shared schema. The change plan marks the steps `modify` and lists them.

## 2. Data

`domain.ts`:

| Item | Change |
|---|---|
| `MAX_NAME` | New constant, 100 |
| `FiltersSchema` | New field `name: z.string().max(MAX_NAME).nullable()`. `null` means "any". A non-null value is already trimmed and not empty |
| `NO_FILTERS` | `name: null` added |
| `RawQuerySchema` | New field `name: z.string().nullable()`. The raw text, before checking |

`carriers.ts` needs no edit: `RunInputSchema` extends `RawQuerySchema`, and `FilteredSchema` uses `FiltersSchema`.

No collection changes. The `searches.filters` text field gains `"name"` in its JSON.

## 3. Behaviour

### Matching (`match.ts`)

```
matches(company, filters, directory):
  if suspended: false
  if filters.name !== null and not company.name.toLowerCase().includes(filters.name.toLowerCase()): false   // new
  if no_account: true
  ... the cargo, region, vehicle and capacity tests, as before
```

- The test uses `toLowerCase()` on both sides. Letters with accents are not folded. That matches requirement 1.9 (no spelling help).
- The result order and the paging code do not change.

### Checking (`steps/pure/search.parseFilters.ts`)

- Empty or blank `name` gives `null`. Otherwise the text is trimmed and kept as typed.
- A trimmed text longer than `MAX_NAME` returns `refuse(ctx.stripId, "name", "company name")`: a `validation` error with the user message "Please check the company name filter." The error names the field and never repeats the typed text, as for the other filters.
- The returned `filters` gains `name`.

### Model (`prompt.ts`, `steps/pure/search.parseModelFilters.ts`)

- `filtersFromModelText` returns `{ ...NO_FILTERS, cargo, vehicle, minKg, region }`, so `name` is `null`. Its edit is only the type: no new line is needed if the object already spreads `NO_FILTERS`. If the compiler asks for it, the line is `name: null`.
- The prompt text is unchanged.

### The address and the form (`form.ts`, `actions.ts`, `page.tsx`)

- `PageQuery` gains `name: string | null`. `readQuery` reads `params.name` with the same `one()` helper (trimmed, empty is `null`).
- `searchUrl` writes `name` first when it is not empty, so the address reads `/search?name=...&cargo=...`.
- `page.tsx` passes `name: q.name` to `runSearch` and `values.name` to the form. The Home example call (`limit: 3`) passes `name: null`.
- The Server Action that reads the form (`actions.ts`) reads the field `name` and builds the address with `searchUrl`. The AI action is unchanged. After an AI search, `searchUrl` builds the address from the model's filters, with `name` null.

### The API (`api.ts`)

- `RunInput` gains `name: string | null`. `input()` reads it with `param(params, "name")`. The strip checks it. The comment above the endpoint lists the new parameter.
- `src/features/site/page.tsx`: the line of the endpoint list changes to say "Find companies by name, cargo, vehicle, minimum capacity (minKg) and region."

### The screen (`ui/FilterForm/FilterForm.tsx`)

- `FilterValues` gains `name: string | null`.
- A text input `name="name"` with the label "Company name", `type="search"`, `maxLength={100}`, `autoComplete="off"`, and `defaultValue={values.name ?? ""}`. It sits first in the form, above the cargo choice, and is full width.
- The chip row that shows the chosen filters shows `Name: <text>` when a name is set. The "clear" link already rebuilds the address without that filter; it gains `name` the same way.
- `hasFilters` includes `name`.
- The empty state, the list and the notices do not change.
- Mobile first: the box is one column wide on a phone, and is not hidden behind the other filters. It reuses the existing `control` class, so no new colour or size is added.

## 4. Errors

| Where | Error | Shown as |
|---|---|---|
| `parseFilters`, name longer than 100 | `validation`, field `name` | "Please check the company name filter." The browser also stops the typing at 100 |
| `findByFilters`, `findFromModel` | as before (`network`, `unexpected`) | as before |
| Model | none | the same fallback notice as before |

## 5. Files

Existing files to change (the change plan lists each):

| File | Change |
|---|---|
| `src/features/search/domain.ts` | `MAX_NAME`, `name` in three schemas and `NO_FILTERS` |
| `src/features/search/match.ts` | the name test in `matches()` |
| `src/features/search/steps/pure/search.parseFilters.ts` | check and trim the name |
| `src/features/search/prompt.ts` | the type only, if the compiler asks |
| `src/features/search/form.ts` | read and write `name` |
| `src/features/search/actions.ts` | read the form field |
| `src/features/search/api.ts` | read `name` from the query |
| `src/features/search/page.tsx` | pass `name` |
| `src/features/search/ui/FilterForm/FilterForm.tsx` | the box and the chip |
| `src/features/search/ui/FilterForm/FilterForm.stories.tsx` | a story with a name set |
| `src/features/search/ui/Home/Home.tsx` | `NO_VALUES` gains `name: null` |
| `src/features/site/page.tsx` | one line of text in the endpoint list |
| `docs/ui-contract.md` | the form's inputs and output, the address, the API line |
| existing test files of the search feature | name cases (listed in the tasks) |

New files: none, apart from this spec's own.

## 6. Tests

- `match.test.ts`: partial name, other letter case, name matching nothing, a `no_account` company matched and not matched by name, name with another filter, a `suspended` company hidden.
- `search.parseFilters.test.ts`: blank is `null`, spaces trimmed, 100 characters pass, 101 fail with a message that names `name` and does not repeat the text.
- `search.parseModelFilters.test.ts` and `prompt.test.ts`: a model reply with a `name` gives `name: null`. The injection test stays green.
- `form.test.ts`: `readQuery` and `searchUrl` carry `name`, trimmed, and leave it out when empty.
- `api.test.ts`: `GET /api/v1/search?name=` returns only the matching companies and returns `filters.name`. A 101-character name returns a `validation` error.
- `search.strips.test.ts`: `search.run` with a name saves it in the search row, and `search.ai` saves `name: null`.
- `FilterForm.stories.tsx`: a story with a name set, and with a name and other filters.
- `tests/e2e/search.test.ts` stays green. It compares the constants with the `companies` feature, and `MAX_NAME` is not one of them.

## 7. Decisions to confirm

| # | Topic | Proposed |
|---|---|---|
| 1 | The name box sits first in the form, full width | proposed |
| 2 | The box is `type="search"`, 100 characters at most, no autocomplete | proposed |
| 3 | The chip says `Name: <text>` | proposed |
| 4 | Letters with accents are not folded to plain letters | proposed |
