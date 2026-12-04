---
created: 2026-12-04
updated: 2026-12-04
---

# PharmaDB: design brief for the UI

This brief matches the PharmaDB UI design spec of 4 Dec 2026. It lists what goes into each screen, what comes out of the API, and the rules the design must keep. The live site is https://nafdac-fda-api.kampuscrave.workers.dev. The code that shows these screens is in each feature's `ui/` folder (`src/features/<feature>/ui/`), the shared shell and components in `src/shared/ui/`, and the route stubs in `src/app/`. The spec that built it is `.kiro/specs/ui-redesign/`.

## 1. What the product is

PharmaDB is a public register of official health data, not a startup site: ruled lines, monospace registration numbers, and no badges that imply a product is safe. It serves the data two ways: a free product check on the web, and free or paid APIs for developers.

The first registers are the NAFDAC Greenbook (Nigeria) and the Ghana FDA register. The landing page presents PharmaDB as a platform, so more health APIs and more countries can be added without a redesign.

Users:
- **A person checking a product.** Phone first. No account. Picks a country, searches once, reads what the register lists.
- **A developer.** Signs up, makes API keys, watches usage, picks a plan.

## 2. Rules the design must keep

1. The UI shows what the API returns. It holds no product data, no ranking and no verdicts of its own.
2. Never write "safe", "genuine", "authentic" or "fake" about a product. Status colours stay neutral for the same reason.
3. A miss says exactly: "Not found in our copy of the register. This does not tell you whether the product is genuine. Check with NAFDAC or Ghana FDA."
4. Country first. The register is chosen before the search. Nigeria and Ghana never share one result list.
5. Every result links to the register page it came from, with the time it was read.
6. Records are copied as published, errors included. Some errors are already on the NAFDAC or Ghana FDA website, and PharmaDB shows records exactly as the regulator does. Say so under results, on the Check page, on the landing page, on API & services and in the footer.
7. No certificate label. "Source certificate not verified" is not shown, because Ghana FDA serves its register over HTTP. The API still returns `tlsVerified`; the UI does not display it.
8. The footer of every page says "Not medical advice" and "Made with Kiro" with the Kiro logo, linked to https://kiro.dev.
9. Countries, services and plans are lists that take a new row. Never two fixed tabs or two fixed columns.
10. Mobile first. Works down to 360 px with no sideways page scroll; wide tables scroll inside their own box. Touch targets at least 44 px. Every page has a dark mode.
11. The site name is PharmaDB. The domain will be pharmadb.africa (to confirm). Use no demo wording.

## 3. Visual system

**Type.** IBM Plex Sans for interface and body text, weights 400 to 700. IBM Plex Mono for registration numbers, endpoints, key prefixes, read times and small uppercase labels. Headings are Plex Sans 600 with tight letter spacing; no display font.

**Colour tokens.** Surfaces use these theme variables, never a fixed hex.

| Token | Light | Dark | Used for |
|---|---|---|---|
| bg | `#F6F6F3` | `#0E1012` | Page background |
| surface | `#FFFFFF` | `#16191C` | Cards, header, panels |
| sunk | `#F0F0EB` | `#1C2024` | Source strip, code chips |
| ink | `#14161A` | `#ECEDEE` | Text, primary buttons, active badges |
| ink2 | `#464B53` | `#B9BEC5` | Secondary text |
| ink3 | `#626871` | `#9399A1` | Labels, captions |
| rule | `#DCDBD4` | `#2C3136` | Borders and dividers |
| accent | `#2440B3` | `#9DB1FF` | Links |
| danger | `#B42318` | `#FF8A80` | Revoke and cancel actions only |
| code | `#14161A` | `#08090A` | Code block background |

**Status badges.** Told apart by shape, not traffic-light colour.

| Status | Badge |
|---|---|
| Active | Solid ink fill, light text |
| Expired | Ink outline |
| Withdrawn | Ink outline on sunk fill, struck through |
| Status unknown | Dashed grey outline |

The category (drug, food, cosmetic, device, other) sits beside the status as a small uppercase mono tag.

**Country tiles.** Flag colours appear only here. A flag swatch plus country name and register name. Nigeria: `#008751` / `#FFFFFF` / `#008751` in vertical bands. Ghana: `#CE1126` / `#FCD116` / `#006B3F` in horizontal bands. The selected tile gets a 2 px ink border. Tiles wrap, so a third country is one more tile.

**Density.** 56 px header, content at most 1200 px wide, side padding 16 to 24 px, section padding 32 to 56 px. On Check the search box sits in the first screen, with no hero image.

## 4. Logo

The entry mark: a P drawn as one line, with a single square in its counter standing for one record found in the register.

- **Lockup.** The mark beside "Pharma" in Plex Sans 600 and "DB" in Plex Mono 500.
- **Small sizes.** At 32 px and below the stroke thickens (2.5, then 3) and the square grows.
- **App icon.** Light mark on an ink rounded square; corner radius about 22% of the icon size.
- **Clear space.** A quarter of the mark's height on every side. Smallest lockup: 96 px wide.
- **Colour.** Always one colour: ink `#14161A` on light, paper `#F6F6F3` on dark. Flag colours never touch the logo.

## 5. Site map and navigation

| Page | Path | The user gives | The page calls |
|---|---|---|---|
| Landing | `/` | Optional quick check: country, search | Goes to Results |
| Check a product | `/check` | Country, one search box | `GET /api/v1/public/search?country=&q=` |
| Results | `/check?country=&q=` | Same | Same |
| Nigeria, Ghana | `/ng`, `/gh` | The search box | Same, one country (SEO landing pages, keep) |
| API & services | `/services` | Nothing | None |
| Pricing | `/pricing` | Currency (`?currency=`) | Plans (`billing.offer`) |
| Sign up, Log in | `/signup`, `/login` | Email, password | Form post; success goes to `/keys` |
| Log out | `POST /logout` | Nothing | Ends the session, removes the cookie, goes to `/login` |
| Docs | `/docs` | Nothing | None |
| API keys | `/keys` | Key name, expiry | List, create, revoke, rotate |
| Usage | `/usage` | Month (`?month=2026-12`) | Counts for that month (`usage.monthOf`) |
| Billing | `/billing` | A plan, currency | Plans, checkout, cancel |

- **Header (guest):** logo, Check, API & services, Pricing, Docs, then Log in and Get API key. On phones the links fold into a menu button and only Get API key stays visible.
- **Header (signed in):** Check, API keys, Usage, Billing, Docs, and an account button.
- **Footer:** short description with the source-errors note, link groups (Product, Developers, Registers), "© 2026 PharmaDB · Not medical advice" and "Made with Kiro".
- **Not found and errors:** an unknown address shows "Page not found" (status 404) with links to Check and the home page. A page error shows "Something went wrong on our side. Please try again." with Try again.
- **Shareable searches:** the address keeps the search, for example `/check?country=GH&q=panadol`. An unknown country becomes NG. A search is cut to 100 characters.

## 6. Pages

### 6.1 Landing (`/`)

- **Hero:** "Official health registers you can check and build on." Buttons: Check a product, Explore the APIs.
- **Quick check:** a small box beside the hero with country chips, one search field and a Check button that goes straight to Results.
- **API & services:** a grid of service cards. Three are live (Product check, Public search API, Product lookup API); dashed "[Next health API]" cards show where new ones go.
- **Where the data comes from:** the two registers with links to their sites, and four principles: copied as published (errors included), one country at a time, always linked to the source, no verdicts.
- **For developers:** "One key for every PharmaDB API", with a `curl` lookup example and its JSON answer.
- **Pricing preview:** Free 60/min and 1,000/month; Pro 600/min and 100,000/month.

### 6.2 Check a product (`/check`)

1. Choose a register: one tile per country, wrapping.
2. Search: one field (100 characters max) and a Check button. The label names the register, for example "Search the Ghana FDA register".
3. Example buttons: `paracetmol` (typo), `acetaminophen` (common name), `panadol` (brand), `A4-1001` (reg. number).

Below the search: a "Registers we read" box, a "Reading a result" section with an example card and four numbered notes, and "An empty result is not a verdict" showing the exact miss wording.

### 6.3 Results (`/check?country=&q=`)

- **Top bar:** country chips, the search field and Check, so a new search never leaves the page.
- **Desktop sidebar:** category filter (All, Drug, Food, Cosmetic, Device, Other) and a box about the current register with the source-errors note. On phones the categories become a row of buttons.
- **Summary line:** "4 results in the Ghana FDA register", the query and share URL in mono, and a Copy link button.
- **List:** up to 20 result cards, best first, then a note on status, dates and source errors.

| State | What shows |
|---|---|
| Results | Result cards |
| Not found | The fixed miss wording, NAFDAC and Ghana FDA buttons, search tips, a link to try the other register |
| 429 | "Too many searches from this address. Try again in N seconds." with a wait bar; Try again disabled |
| No network | "The search could not reach the server. Check your connection and try again." |
| 5xx | "Something went wrong on our side. Please try again." |
| 400 | The API's own message, for example "Choose a country: NG, GH." |

### 6.4 API & services

A numbered list of services, one row each: name, Live tag, description, endpoint, then You give, You get, Access and Limit, with a button. The last row is a dashed "[Next service name]" slot. Below: Registers covered (flag, register, site link) and a call to get an API key.

| Service | Endpoint | Access | Limit |
|---|---|---|---|
| Register check (web) | none | Free, no account | 20/min per address |
| Public search API | `GET /api/v1/public/search?country=&q=` | Free, no key | 20/min per address |
| Product lookup API | `GET /api/v1/products/{country}/{regNo}` | API key, Free or Pro | 60 to 600/min |

### 6.5 Pricing

A USD / NGN / GHS switch beside the heading. Prices are set in USD; any other currency shows a conversion note.

| | No key | Free | Pro |
|---|---|---|---|
| Price / month | $0 | $0 | [USD price] |
| Requests per minute | 20 per address | 60 | 600 |
| Requests per month | [confirm] | 1,000 | 100,000 |
| Lookup by reg. number | Not included | Included | Included |
| Usage dashboard | Not included | Included | Included |

Two short answers follow: a request over the limit gets a 429 with the wait in seconds, and a `not_found` lookup counts as one request.

### 6.6 API keys (`/keys`, signed in)

- **Show-once panel:** after create or rotate, the full key in mono with Copy key, the warning that it is shown only once, and "I have saved it".
- **Create a key:** a key name and an expiry choice (30, 90 or 365 days, custom 1 to 365, or never).
- **Your keys:** one row per key with name, state badge (Active, Expired, Revoked), prefix, created, last used and expiry. Active keys get Rotate and Revoke.

### 6.7 Usage (`/usage`, signed in)

- A month picker (`2026-12` format).
- This month's total against the plan limit, with a bar, the percentage used, requests left and the reset date.
- A by-endpoint table with OK, client errors, server errors and total, plus a total row. A note explains that a `not_found` lookup counts as OK.

### 6.8 Billing (`/billing`, signed in)

- The same currency switch as Pricing.
- A current-plan panel with limits and next charge.
- Free and Pro cards with Upgrade or Switch buttons.
- A Cancel Pro section, shown only on Pro, saying limits drop to Free after the renewal date.
- Checkout opens on [payment provider]. The plan table in the code still holds NGN prices and payments are fake; the price area must take the currency switch.

## 7. Shared components

Designed once and reused.

| Component | Used on | Contents | Settings |
|---|---|---|---|
| Header | Every page | Logo, nav links, Log in and Get API key, or the account button | Compact (phone menu), Signed in, Active link |
| Footer | Every page | Description with source-errors note, three link groups, "Not medical advice", "Made with Kiro" | None |
| Result card | Check, Results | Category tag, status badge, name, common name or ingredients, facts, source strip | The API result (Hit) |
| Account menu | Keys, Usage, Billing | API keys, Usage, Billing, Docs; current plan box on desktop | Active item, Compact (tab row on phones) |

**Result card facts** appear only when present, in this order: Registration number (mono), Company, Form, Strength, Approved, Expires. The source strip at the bottom shows the register link, the read time (for example "Read 3 Dec 2026, 14:10 UTC") and why it matched: registration number, product name, common name, ingredient, or brand or alias.

## 8. API contract

### 8.1 Search (public, no key)

Request: `GET /api/v1/public/search?country=NG|GH&q=<text>` (optional `category`). At most 20 requests a minute per address.

Success: `{ "data": { "results": [ Hit, ... ] } }`. At most 20 hits, best first. An empty list is a normal answer, not an error.

| Hit field | Type | Notes |
|---|---|---|
| `id` | text | |
| `country` | `NG` or `GH` | |
| `regNo` | text | Registration number |
| `name` | text | Product name |
| `category` | `food`, `drug`, `cosmetic`, `device`, `other` | Category tag |
| `synonym` | text or null | Common name |
| `ingredients` | text or null | |
| `form` | text or null | Tablet, syrup and so on |
| `strength` | text or null | |
| `roa` | text or null | Route of administration |
| `applicant` | text or null | Company |
| `approvedOn`, `expiresOn` | date text or null | |
| `status` | `active`, `expired`, `withdrawn`, `unknown` | Status badge. `unknown` reads "Status unknown" |
| `source` | `nafdac` or `ghana-fda` | |
| `sourceUrl` | link | Register link in the source strip |
| `fetchedAt` | time | Read time in the source strip |
| `tlsVerified` | true or false | Not shown (rule 7) |
| `score` | number | Higher is closer; sets the order only |
| `matchedOn` | `regNo`, `name`, `synonym`, `ingredients` or `alias` | Why it matched |

### 8.2 Lookup (needs an API key; shown as a code example)

`GET /api/v1/products/{country}/{regNo}` with the key in `Authorization: Bearer <key>` (`X-API-Key: <key>` works too). A success is wrapped in `data`: `{ "data": { "result": "found" | "not_found", "product"?: Hit, "message": text } }`. A miss is a normal 200 answer and counts as one request.

### 8.3 Errors

Shape: `{ "error": { "code": kind, "message": text, "request_id": id } }`; the id is also in the `x-request-id` header. A 429 carries `Retry-After` in seconds. What each status shows is in the Results state table (6.3).

### 8.4 Keys

Each row: `id`, `name`, `prefix`, `createdAt`, `lastUsedAt` (or null), `expiresAt` (or null), `revokedAt` (or null), `state` (`active`, `revoked`, `expired`).

### 8.5 Usage

`{ month, total, byEndpoint: [ { endpoint, ok, clientError, serverError, total } ] }`. The month is like `2026-12`.

## 9. Screen states to design

- **Check and Results:** empty box with the example buttons, loading, results, not found, no network, 5xx, 400, rate limited.
- **Result card:** a long name, a missing company, an expired product, a withdrawn product, status unknown.
- **Keys:** no keys yet, one key just created (show-once panel), a revoked key, an expired key.
- **Usage:** no requests yet, near the plan limit.
- **Billing:** on Free, on Pro (with Cancel Pro).

## 10. SEO (built; keep it)

Each page has its own title, a canonical link built from `SITE_URL`, and one `<h1>`; public pages also have a description. The Open Graph card is `src/app/opengraph-image.png` in the new look. The WebSite structured data with the search action (`/check?q=`) is on the home page only. `/ng` and `/gh` are real landing pages. `sitemap.xml` lists `/`, `/check`, `/ng`, `/gh`, `/services`, `/pricing` and `/docs`; `robots.txt` blocks the API, the developer area, the auth pages and `/logout`.

## 11. What not to build

No product data held in the UI. No notes or favourites. No chat. No medical advice. No mobile app.

## 12. Decided

- Paths: API & services is `/services`, Pricing is `/pricing`, Docs is `/docs`; the check moved to `/check`, and old `/?country=&q=` links redirect there.
- The API key goes in `Authorization: Bearer` (or `X-API-Key`), as the API already reads it.
- Log in and Sign up are designed pages; after either, the user lands on `/keys`. There is no Forgot password link, because no reset flow exists.
- The header knows a visitor is signed in from the session cookie, without a database read; a stale cookie shows the signed-in header and the page's not-signed-in message.
- Prices with no USD amount show a placeholder and a note; the UI never invents a number.

## 13. Open items

- Set the Pro price in USD, the exchange-rate source for NGN and GHS, and the billing currency.
- Name the payment provider for checkout.
- Confirm whether keyless public search has a monthly cap.
- Confirm the production domain.
- Use the official Kiro logo in the footer.
- Fill the "[Next health API]" and "[Next service name]" slots, or hide them until launch.
- Design the Sign up and Log in screens.
