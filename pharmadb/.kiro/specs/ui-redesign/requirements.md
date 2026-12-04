---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: PharmaDB UI redesign (feature F6)

## Introduction

This spec builds the whole front end from the PharmaDB UI design spec of 4 Dec 2026 (summarised in `docs/ui-brief.md`). It replaces design C ("two registers") with the public-register look: ruled lines, IBM Plex type, a neutral palette and status badges that differ by shape. It adds a landing page, an API & services page and a Pricing page. It moves the product check to `/check`, and redraws Results, API keys, Usage and Billing. It adds the pages the design left out: designed Log in and Sign up screens, a Docs page, and the not-found and error pages.

It covers every screen at 360 px to 1280 px wide, in light and dark mode.

It does not cover:
- the real Pro price, the exchange-rate source or a real payment provider (open items in the brief)
- a monthly cap for keyless search
- the production deploy
- any change to what the API returns, except the two new read strips in requirement 9.

### Terms

- **Landing**: the new home page `/`.
- **Check**: the product check page `/check`, with no search yet.
- **Results**: `/check?country=..&q=..`, the same page with a search.
- **Developer area**: `/keys`, `/usage`, `/billing`, behind sign-in.
- **Shell**: the header and footer every page shares.

### Proposed defaults

Values marked **(proposed)** are assumptions. They become decisions when you confirm them in the last section.

---

## Requirements

### Requirement 1: Content rules (every page)

**User Story:** As a person checking a product, I want the site to tell me only what the register says, so that I am not misled about a product.

#### Acceptance Criteria

1. THE UI SHALL show what the API returns and SHALL hold no product data, ranking or verdict of its own.
2. NO page, label, badge or message SHALL contain the words "safe", "genuine" (except in the fixed miss wording), "authentic" or "fake" about a product.
3. A search with no result SHALL show exactly: "Not found in our copy of the register. This does not tell you whether the product is genuine. Check with NAFDAC or Ghana FDA."
4. THE register SHALL be chosen before a search. Nigeria and Ghana results SHALL never share one list.
5. EVERY result SHALL link to the register page it came from (`sourceUrl`) and show when it was read (`fetchedAt`).
6. THE note that records are copied as published, errors included, SHALL appear under results, on Check, on Landing, on API & services and in the footer.
7. THE "Source certificate not verified" label SHALL NOT be shown. The API keeps returning `tlsVerified`.
8. Countries, services and plans SHALL be drawn from lists, so one more entry adds one more tile, row or card without layout changes.

### Requirement 2: Visual system

**User Story:** As a visitor, I want every page to look like one public register.

#### Acceptance Criteria

1. THE site SHALL use IBM Plex Sans (400 to 700) for interface and body text, and IBM Plex Mono for registration numbers, endpoints, key prefixes, read times and small uppercase labels. The fonts SHALL be served from the site itself, with no call to a third-party font host. **(proposed)**
2. Colours SHALL come from the ten theme tokens of the brief (bg, surface, sunk, ink, ink2, ink3, rule, accent, danger, code), in light and dark values. No surface SHALL use a fixed hex, except the flag colours on country tiles and the Kiro logo.
3. Dark mode SHALL follow the system setting (`prefers-color-scheme`). There SHALL be no manual switch. **(proposed)**
4. Text SHALL meet a contrast of at least 4.5 to 1 on its background in both modes.
5. Status badges SHALL differ by shape: Active solid ink, Expired ink outline, Withdrawn outline on sunk fill and struck through, Status unknown dashed grey outline. The category SHALL sit beside it as an uppercase mono tag.
6. Country tiles SHALL show a flag swatch (Nigeria vertical `#008751 / #FFFFFF / #008751`, Ghana horizontal `#CE1126 / #FCD116 / #006B3F`), the country name and the register name. The selected tile SHALL have a 2 px ink border. Tiles SHALL wrap.
7. Layout SHALL use a 56 px header, content at most 1200 px wide, 16 to 24 px side padding and 32 to 56 px section padding.
8. EVERY page SHALL work from 360 px wide with no sideways page scroll. Wide tables SHALL scroll inside their own box. Touch targets SHALL be at least 44 px.

### Requirement 3: Logo

#### Acceptance Criteria

1. THE logo SHALL be the entry mark (a one-line P with one square in its counter), drawn as inline SVG in one colour: ink on light, paper on dark.
2. THE lockup SHALL set "Pharma" in Plex Sans 600 and "DB" in Plex Mono 500 beside the mark.
3. AT 32 px and below, the stroke SHALL thicken (2.5, then 3) and the square SHALL grow.
4. THE favicon and app icon SHALL be the light mark on an ink rounded square, radius about 22% of the size.
5. Flag colours SHALL never touch the logo.

### Requirement 4: Shell

**User Story:** As a visitor, I want the same header and footer everywhere, so that I always know where I am.

#### Acceptance Criteria

1. THE guest header SHALL show the logo, Check, API & services, Pricing, Docs, then Log in and Get API key. On phones the links SHALL fold into a menu button, and only Get API key SHALL stay visible.
2. THE signed-in header SHALL show Check, API keys, Usage, Billing, Docs and an account button. The account button SHALL open a menu with the developer pages and Log out.
3. THE header SHALL know a visitor is signed in when the session cookie is present. It SHALL NOT look up the session in the database on every page. **(proposed)**
4. THE current page's link SHALL be marked (`aria-current="page"` and a visible style).
5. "Docs" SHALL link to the Docs page `/docs` (requirement 15).
6. THE footer SHALL show a short description with the source-errors note, link groups (Product, Developers, Registers), "© 2026 PharmaDB · Not medical advice", and "Made with Kiro" with the Kiro logo linked to https://kiro.dev (new tab, `rel="noopener noreferrer"`).
7. THE header and footer SHALL each be one shared component, used by the root layout.

### Requirement 5: Landing (`/`)

**User Story:** As a first-time visitor, I want to see what PharmaDB is and check a product straight away.

#### Acceptance Criteria

1. THE hero SHALL read "Official health registers you can check and build on.", with the buttons Check a product (`/check`) and Explore the APIs (`/services`).
2. A quick check box beside the hero SHALL have country chips, one search field and a Check button that opens Results.
3. AN API & services grid SHALL show one card per live service (Product check, Public search API, Product lookup API). Placeholder "[Next health API]" cards SHALL be hidden until a service exists. **(proposed)**
4. "Where the data comes from" SHALL list the registers with links to their sites and the four principles: copied as published (errors included), one country at a time, always linked to the source, no verdicts.
5. "For developers" SHALL show "One key for every PharmaDB API" with a `curl` lookup example and its JSON answer.
6. A pricing preview SHALL show Free 60/min and 1,000/month and Pro 600/min and 100,000/month, with a link to Pricing.
7. AN old shared address `/?country=..&q=..` SHALL redirect to `/check?country=..&q=..`, so links shared before this change keep working. **(proposed)**

### Requirement 6: Check and Results (`/check`)

**User Story:** As a person with a product in hand, I want to search one register on my phone and read what it lists.

#### Acceptance Criteria

1. Check SHALL show, in order: register tiles, one search field (100 characters at most) labelled with the register ("Search the Ghana FDA register") and a Check button, then four example buttons with their hint: `paracetmol` (typo), `acetaminophen` (common name), `panadol` (brand), `A4-1001` (reg. number).
2. THE search box SHALL be visible in the first screen at 360 by 640 px, with no hero image.
3. BELOW the search, Check SHALL show "Registers we read", "Reading a result" (an example card with four numbered notes) and "An empty result is not a verdict" with the fixed miss wording.
4. Results SHALL keep a top bar with country chips, the search field and Check, so a new search never leaves the page.
5. ON desktop, Results SHALL show a sidebar with the category filter (All, Drug, Food, Cosmetic, Device, Other) and a box about the current register with the source-errors note. On phones the categories SHALL be a row of buttons.
6. THE category filter SHALL send the API's `category` parameter and SHALL be kept in the address. **(proposed)**
7. A summary line SHALL read "N results in the <register>", with the query and share address in mono and a Copy link button.
8. THE list SHALL show up to 20 result cards in the API's order, then a note on status, dates and source errors.
9. Results SHALL show these states: results; not found (fixed wording, NAFDAC and Ghana FDA buttons, search tips, a link to try the other register); 429 ("Too many searches from this address. Try again in N seconds." with a wait bar, Try again disabled until the wait ends); no network; 5xx; 400 (the API's own message); and loading.
10. THE address SHALL keep the search (`/check?country=GH&q=panadol`). An unknown country SHALL become NG. The query SHALL be cut to 100 characters. Back and forward SHALL work.
11. `/ng` and `/gh` SHALL stay as country landing pages with their own title and description, showing Check with the country chosen.

### Requirement 7: Result card

#### Acceptance Criteria

1. A card SHALL show the category tag, the status badge, the name, the common name or ingredients, the facts, and a source strip.
2. Facts SHALL appear only when present, in this order: Registration number (mono), Company, Form, Strength, Approved, Expires.
3. THE source strip SHALL show the register link, the read time as "Read 3 Dec 2026, 14:10 UTC", and why it matched: registration number, product name, common name, ingredient, or brand or alias.
4. THE card SHALL be one shared component used by Check (the example card) and Results.

### Requirement 8: API & services (`/services`) and Pricing (`/pricing`)

**User Story:** As a developer, I want to see what I can call, what it costs and its limits.

#### Acceptance Criteria

1. API & services SHALL list services as numbered rows: name, Live tag, description, endpoint, You give, You get, Access, Limit, and a button. The three services and limits SHALL be those of the brief (section 6.4). The "[Next service name]" slot SHALL be hidden until launch. **(proposed)**
2. Below it, "Registers covered" SHALL list flag, register and site link, followed by a call to get an API key.
3. THE paths SHALL be `/services` and `/pricing`. **(proposed)**
4. Pricing SHALL show a USD / NGN / GHS switch beside the heading, and a table with the columns No key, Free and Pro, and the rows of the brief (section 6.5).
5. Plan names, prices and limits on Pricing SHALL come from the plans the billing feature stores, not from text in the page.
6. UNTIL a Pro price in USD and an exchange-rate source are decided, Pricing SHALL show the stored price as stored and the placeholder "[USD price]" where the price is not set in USD. NGN and GHS SHALL show a conversion note and no invented number. **(proposed)**
7. THE monthly cap for keyless search SHALL show "Not set" until it is decided. **(proposed)**
8. Pricing SHALL answer two questions: a request over the limit gets a 429 with the wait in seconds, and a `not_found` lookup counts as one request.

### Requirement 9: Developer area

**User Story:** As a signed-in developer, I want to manage keys, see usage and change plan.

#### Acceptance Criteria

1. Keys, Usage and Billing SHALL share an account menu (API keys, Usage, Billing, Docs, and the current plan box on desktop). On phones it SHALL be a tab row.
2. API keys: after create or rotate, a show-once panel SHALL show the full key in mono with Copy key, the warning that it is shown only once, and "I have saved it", which closes the panel.
3. API keys: the create form SHALL take a key name and an expiry of 30, 90 or 365 days, a custom 1 to 365, or never.
4. API keys: each key row SHALL show name, state badge (Active, Expired, Revoked), prefix, created, last used and expiry. Active keys SHALL have Rotate and Revoke. Revoke SHALL use the danger colour.
5. Usage SHALL have a month picker (`2026-12` format). Choosing a month SHALL show that month's counts. **(proposed: new read strip `usage.monthOf`)**
6. Usage SHALL show the month's total against the plan's monthly limit, with a bar, the percentage used, requests left and the reset date (the first day of the next month, UTC).
7. Usage SHALL show a by-endpoint table (OK, client errors, server errors, total) with a total row, and a note that a `not_found` lookup counts as OK.
8. Billing SHALL show the currency switch, a current-plan panel with limits, Free and Pro cards with Upgrade or Switch, and a Cancel Pro section shown only on Pro.
9. THE next charge and renewal date SHALL be shown only when the payment provider supplies them. Until then the Cancel Pro text SHALL say limits drop to Free "at the end of the current billing period". **(proposed)**
10. Log in and Sign up are covered by requirement 14.
11. EACH developer page SHALL say plainly when the visitor is not signed in, with a Log in link.

### Requirement 10: SEO and accessibility

#### Acceptance Criteria

1. EACH page SHALL have a unique title and description, one `<h1>`, a canonical link from `SITE_URL`, and the existing Open Graph data.
2. `sitemap.xml` SHALL list `/`, `/check`, `/ng`, `/gh`, `/services` and `/pricing`. `robots.txt` SHALL keep blocking the API and the developer area.
3. THE JSON-LD `SearchAction` SHALL point to `/check?q={search_term_string}`.
4. THE page SHALL have exactly one `<main>` (feature pages SHALL not nest a second one inside the layout's).
5. EVERY control SHALL be reachable by keyboard with a visible focus ring. Status SHALL never be told by colour alone.

### Requirement 11: Build rules

#### Acceptance Criteria

1. Components SHALL live in their feature's `ui/` folder, or `src/shared/ui/` when two or more features use them. No feature SHALL import another.
2. EVERY new or changed component SHALL have a story file with one story per end state (requirement 13).
3. Labels, badges, addresses, formats and error texts SHALL live in plain view functions with table tests. Components SHALL only draw.
4. Route files SHALL re-export the page from its feature.
5. `pnpm check` SHALL pass.

### Requirement 12: Checks

1. EVERY story SHALL be looked at at 360 px and 1280 px, in light and dark mode, before a screen is called done.
2. THE built site SHALL be run locally, and every page fetched and looked at at 360 px and 1280 px.
3. A test SHALL fail if the limits shown on Landing or API & services differ from the stored plan seed or the anonymous limit.

### Requirement 13: Story states

- **Shell:** guest, signed in, phone menu open, active link.
- **Check and Results:** empty with examples, loading, results, not found, 429 counting down, no network, 5xx, 400.
- **Result card:** active, long name, missing company, expired, withdrawn, status unknown, few details.
- **Keys:** no keys yet, one key just created (show-once), a revoked key, an expired key.
- **Usage:** no requests yet, part used, near the limit, a past month.
- **Billing and Pricing:** on Free, on Pro with Cancel Pro, each currency.
- **Log in, Sign up:** empty, sending, error, password shown.
- **Docs:** desktop with the side index, phone.
- **Not found, error:** each.

### Requirement 14: Log in and Sign up (`/login`, `/signup`)

**User Story:** As a developer, I want to create an account or sign in quickly, so that I can get an API key.

#### Acceptance Criteria

1. BOTH pages SHALL be designed in the new visual system: a form panel and, on desktop, a side panel saying what an account gives (API keys, usage dashboard, plans) with an example key prefix in mono. On phones the side panel SHALL be left out.
2. Sign up SHALL ask for email and password, show the rule "At least 10 characters" under the password, and say that product checks need no account (link to `/check`).
3. Log in SHALL ask for email and password.
4. THE password field SHALL have a Show / Hide button (44 px, keyboard reachable, `aria-pressed`).
5. Errors SHALL be the strip's user message, shown in the form above the button, linked to the form with `aria-describedby`, and announced (`role="alert"`).
6. WHILE sending, the button SHALL show "Logging in…" or "Creating account…" and the fields SHALL be disabled.
7. AFTER a successful log in or sign up, the user SHALL land on `/keys`. **(proposed; today it is `/`)**
8. EACH page SHALL link to the other ("New here? Create an account", "Already have an account? Log in").
9. THERE SHALL be no "Forgot password" link, because no reset flow exists. **(proposed; open item)**
10. Log out SHALL be a POST to `/logout`, which ends the session, removes the cookie and goes to `/login`. The shared header SHALL use it, so no feature imports the accounts feature.

### Requirement 15: Docs (`/docs`)

**User Story:** As a developer, I want one page that tells me how to call the API.

#### Acceptance Criteria

1. Docs SHALL cover: getting a key, sending it (`Authorization: Bearer`, marked to confirm), the two public and keyed endpoints with parameters, the Hit fields, the lookup answer, errors and their shape, rate limits and the 429 wait, and the source-errors note.
2. ON desktop, a side index SHALL link to each section. On phones the index SHALL be a short list at the top.
3. CODE examples SHALL use the `code` token background and scroll inside their own box.
4. THE content SHALL be static data in a view file, with the limits checked by the copy test (requirement 12.3).

### Requirement 16: Not found and error pages

#### Acceptance Criteria

1. AN unknown address SHALL show a not-found page in the shell: "Page not found", with links to Check and the home page, and HTTP status 404.
2. AN unexpected page error SHALL show "Something went wrong on our side. Please try again." with a Try again button, and no internal detail.

## Confirmed decisions

| Item | Status |
|---|---|
| Fonts served from the site (R2.1) | proposed |
| Dark mode follows the system, no switch (R2.3) | proposed |
| Signed-in header from the cookie only (R4.3) | proposed |
| Placeholder "[Next …]" cards and rows hidden until launch (R5.3, R8.1) | proposed |
| Old `/?country=&q=` addresses redirect to `/check` (R5.7) | proposed |
| Category filter uses the API parameter and the address (R6.6) | proposed |
| Paths `/services` and `/pricing` (R8.3) | proposed |
| Prices and conversion shown as placeholders until decided (R8.6) | proposed |
| Keyless monthly cap shows "Not set" (R8.7) | proposed |
| Month picker through a new read strip `usage.monthOf` (R9.5) | proposed |
| Renewal date shown only when the provider supplies it (R9.9) | proposed |
| After log in or sign up, go to `/keys` (R14.7) | proposed |
| No "Forgot password" link until a reset flow exists (R14.9) | proposed |
