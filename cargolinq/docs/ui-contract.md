---
created: 2026-12-04
updated: 2026-12-04
---

# UI contract: what feeds each screen

For a designer or a design tool. It lists only the data a screen receives, what the user can send back, and the states a screen must handle. It makes no choice of layout, color, font or spacing.

Rules that hold for every screen:

- The UI shows only what the server returns. It holds no company data and no fixed lists of its own, except the fixed choices listed under "Allowed values".
- The screens are for a phone first. Every form works as a plain form, with no script needed to send it.
- Every screen that reads data has four states: **loading**, **empty**, **ready**, **error**.
- An **error** is one of two kinds. A *message* error carries a sentence to show as it is. A *reference* error carries no sentence of its own: the screen shows a fixed text ("Something went wrong on our side. Please try again.") and the reference code.

## Allowed values (fixed choices)

| Name | Values |
|---|---|
| Cargo type | `drugs`, `food`, `tyres`, `general` |
| Vehicle type | `motorbike`, `van`, `pickup`, `truck`, `trailer` |
| Region | Ahafo, Ashanti, Bono, Bono East, Central, Eastern, Greater Accra, North East, Northern, Oti, Savannah, Upper East, Upper West, Volta, Western, Western North |
| Company tag | `Verified`, `Pending`, `No account`, `Suspended` |

## Shared pieces

**Company card** (used in the list and in search results). Input:

| Field | Type | Note |
|---|---|---|
| id | text | goes into the address of the company page |
| name | text | |
| city | text | |
| region | text | |
| tag | one of Verified, Pending, No account | `Suspended` never appears in a list |
| cargoTypes | list of cargo types | empty when `details` is `unknown` |
| vehicleTypes | list of vehicle types | empty when `details` is `unknown` |
| details | `known` or `unknown` | `unknown` means nothing is on file, so the card must say so |

Output: a click on the card opens `/companies/<id>`.

**Page of results** (list and search). Input: `items` (list of cards), `total` (number), `nextCursor` (text or none). Output: when `nextCursor` exists, a link to the next page.

## Screens that exist

### Company list: `/companies`

- Input from the address: `cursor` (optional text).
- Data: a page of results. 20 cards per page. Verified companies come first, then the others, each group by name.
- Output: open a card, follow the link to the next page.
- States: loading; empty ("No companies are listed yet."); ready; error (message: "That page link is not valid."; or reference).

### Company page: `/companies/<id>`

- Input from the address: the company id.
- Data:

| Field | Type | Note |
|---|---|---|
| name, tag | text, tag | |
| phones | list of text | each is a phone number the user may call |
| email | text or none | |
| address | text or none | |
| city, region | text | |
| vehicles | list of { id, type, capacityKg, volumeM3 or none, refrigerated } | empty for a company with the tag `No account` |
| services | list of { id, cargoTypes, regions, priceRule } | `priceRule` is free text of up to 300 characters, empty for `No account` |
| source | { url, name, fetchedAt } or none | present only for `No account`: where the details came from, and when |

- A company with the tag `No account` must show: contact details, the source (a link and a date), and a clear statement that the company has no account here. It has no vehicles, services or price.
- Output: call a phone, write to an email, follow the source link, go back to the list.
- States: loading; ready; error (message: "We could not find that company."; or reference).

### Search: `/search`

- Input from the address (all optional, all text): `name`, `cargo`, `vehicle`, `minKg`, `region`, `cursor`, `ai` (`1` when the filters were chosen by the AI), `notice` (`cap` or `off`).
- The filter form fills itself from the address. Its fields:

| Field | Input | Choices |
|---|---|---|
| name ("Company name", shown first) | text, at most 100 characters, or empty. Part of a company name, any letter case | |
| cargo | one choice or "any" | cargo types |
| vehicle | one choice or "any" | vehicle types |
| minKg | whole number of kilograms, 1 to 1,000,000, or empty | |
| region | one choice or "any" | regions |

- Output of the form: sends `name`, `cargo`, `vehicle`, `minKg`, `region` to `/search` as address parameters.
- Data: a page of results (see shared pieces). Verified first, then the others. A company with the tag `No account` matches every filter except the name, and shows `details: unknown`.
- Notices the screen must be able to show:
  - when `ai=1`: "The AI chose these filters. Change them below and search again."
  - when `notice=cap`: "Daily AI limit reached"
  - when `notice=off`: "AI is off, use the filters"
- States: loading; empty ("No companies fit these filters. Try fewer filters."); ready; error (message: "Please check the company name filter.", "Please check the cargo type filter.", or the vehicle, capacity or region filter; or "That page link is not valid."; or reference).

### AI box (on the search screen)

- Shown only to a signed-in user. A visitor sees: "Sign in to describe your cargo in your own words. You can still use the filters below." with a link to `/login`.
- Input: one line of text, 1 to 300 characters.
- Output: sends `text`. On success the user leaves for `/search` with the chosen filters in the address (see Search). On failure the box stays and shows the error.
- Errors (message): "Please type between 1 and 300 characters."; "Please sign in to use the AI search."; or reference.
- States: ready; working (while the request runs).

### Your company: `/company`

- A visitor sees: "Please sign in to add or change your company." with a link to `/login`.
- A signed-in user sees the status tag of their company (none when they have no company yet) and the profile form, filled in with what is stored. With no company the form is blank. A company that cannot be changed (tag `Suspended` or `No account`) sees its tag and the note "This company cannot be changed here." and no form.
- Data (from `companies.mine`): `{ exists, editable, tag or none, values }`. `values` has the same fields the form sends, as text: name, phones (one text, separated by commas), email, address, city, region, vehicles (type, capacityKg, volumeM3, refrigerated), services (cargoTypes, regions, priceRule).
- Saving replaces the stored profile and its vehicles and services with what the form holds. It never changes the status.
- Form fields, all text unless stated:

| Field | Rule |
|---|---|
| name | required, up to 80 characters |
| phones | required, separated by commas or line breaks, 1 to 5, each 7 to 20 characters of digits, spaces, `+` and `-` |
| email | optional, must look like an email, up to 120 characters |
| address | optional, up to 200 characters |
| city | required, up to 60 characters |
| region | required, one choice |
| vehicles (up to 20 rows) | per row: type (one choice or none; a row with no type is skipped), capacityKg (number above 0), volumeM3 (optional number above 0), refrigerated (yes or no) |
| services (up to 10 rows) | per row: cargoTypes (one or more choices), regions (one or more choices), priceRule (optional text, up to 300 characters); a row with nothing in it is skipped |

- The form shows one row more than the company has, with at least 3 vehicle rows and 2 service rows. It also sends two hidden whole numbers, `vehicleRows` and `serviceRows`, which say how many rows it showed. The server reads that many rows.
- Output: sends the form. Success data: `{ companyId, created }`. Messages to show: "Your company is saved. It is now pending a check." when `created` is true, "Your company is saved." otherwise.
- Errors (message): "Please check the <field>." where `<field>` is one of: company name, phone numbers, email, address, city, region, vehicles, services; "A company with that name is already listed. Please choose another name."; "You cannot change this company."; "Please sign in to edit your company."; or reference.
- States: ready; saving.

## Platform screens (from the skeleton)

### Sign in `/login` and sign up `/signup`

- Input: `email` (text, up to 254 characters), `password` (text).
- Output: on success the user is sent to `/`. On failure an error is shown (message or reference).

### API keys `/keys` (signed in)

- Data: a list of keys: `{ id, name, prefix, createdAt, lastUsedAt or none, expiresAt or none, revokedAt or none, state }`, where `state` is `active`, `revoked` or `expired`.
- Output: create a key (`name` up to 60 characters, `expiresInDays` optional whole number 1 to 365); revoke a key; rotate a key (both by `keyId`).
- A created or rotated key returns `{ id, name, prefix, key, createdAt, expiresAt }`. The full `key` is shown **once** and can never be read again, so the screen must make that clear and let the user copy it.
- States: loading; empty (no keys); ready; error.

### Billing `/billing` (signed in)

- Data: the current plan and every plan on offer. A plan is `{ id, name, priceMinor, currency, perMinute, perMonth, features }`. `priceMinor` is in the smallest unit of the currency, so the screen must divide it for display. The subscription, when there is one, shows its status.
- Output: choose a plan (`planId`) which sends the user to the payment page; cancel the subscription.
- States: loading; ready; error.

### Usage `/usage` (signed in)

- Data: `{ month, total, byEndpoint }`, where `byEndpoint` is a list of an endpoint name with its count.
- Output: none.
- States: loading; empty (no use this month); ready; error.

## The shell and the product pages (frontend spec)

### Shell (every page)

- Data: whether someone is signed in (from the Auth port, through `currentPrincipal()`). No strip runs for it.
- Header: the logo linking to `/`; links to Search (`/search`), Services, Pricing, Developers and List your company (`/company`); the current one is marked. A visitor sees "Sign in" (`/login`) and "API key" (`/keys`). A signed-in user sees "API key" and an account menu with API keys, Usage, Billing, Your company and "Sign out".
- Output: "Sign out" sends a form that runs `accounts.logout`, removes the session cookie and goes to `/login`.
- Footer: links to Services, Pricing, Developers and List your company, and the year.
- The account pages (`/keys`, `/usage`, `/billing`, `/company`) show tabs for the four of them (on `/company`, only when signed in).

### Home `/`

- Data (from `search.run` with no filters and a limit of 3): up to three company cards, shown as examples. States: ready; empty (no examples shown); error (the examples are left out).
- Output: the AI box (as on the search screen, with a sign-in note for a visitor); the filter form, which sends `name`, `cargo`, `vehicle`, `minKg` and `region` to `/search`.
- Product text only besides that: the tag legend, the service cards and the API band (links to `/keys` and `/pricing`).

### Services `/services`

- Data: none. Product text: the service cards (title, one line, how each is reached: Web, API, Sign in, Free, Free tier, Paid plans, Coming soon).

### Pricing `/pricing`

- Data (from `billing.offer`, no sign-in needed): `{ plans }`, each `{ id, name, priceMinor, currency, perMinute, perMonth, features }`, cheapest first. `priceMinor` is in pesewas for `GHS`.
- Output: "Get a free key" links to `/keys`; "Choose <plan>" links to `/billing`. A visitor is asked to sign in there.
- States: loading; empty ("No plans are on offer yet."); ready; error (reference).
- Product text: the "On the website" list (search, AI search and listing a company are free).

### Developers `/developers`

- Data: none. Product text: how to send a key (`Authorization: Bearer <key>` or `X-API-Key`), a sample request with a relative path, and the routes: `GET /api/v1/search`, `POST /api/v1/search/ai`, `GET /api/v1/companies`, `GET /api/v1/companies/{id}`, `GET /api/v1/me`, each marked "No key needed" or "API key or sign-in". Links to `/keys` and `/pricing`.

## What the screens do not do

No chat. No map. No payment between a shipper and a company. No review or rating. No photo. No company opens or edits another company. A shipper never edits a company.
