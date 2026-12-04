---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Frontend, built from the design handoff

## Introduction

Every screen in `docs/ui-contract.md` already works, but with plain placeholder styling. This spec rebuilds them from the design handoff (`cargolinq-design.zip`, the `HANDOFF.md` file, seven `.dc.html` screens and four logo files). It also adds the pages the design uses but the app does not have: home, services, pricing and developers. The sign-in and sign-up pages get the design's narrow form card.

As the handoff says, **the contract decides** what each screen shows and the exact words it uses, and **the design decides** how it looks. Where the two disagree, this spec follows the contract and lists the gap under "Gaps between the design and the contract".

### Terms

- **Design file**: a `.dc.html` file from the handoff. It is a picture of the screen, not code to copy in.
- **Tokens**: the colours, fonts, sizes, corners and spacing listed in `HANDOFF.md` under "Tokens".
- **Shell**: the header, the account tab row and the footer that every page shares.
- **Message error / reference error**: as in the contract.

### Proposed defaults

Values marked **(proposed)** are shown for review. They become decisions only when marked `confirmed` or `changed` in the last section.

---

## Requirements

### Requirement 1: Keep the design in the repository

**User Story:** As a builder, I want the handoff in the repository, so that the next change can check against it.

#### Acceptance Criteria

1. THE handoff SHALL be copied unchanged to `docs/design/` (**proposed**): `HANDOFF.md`, `screens/*.dc.html` and `logo/*.svg`.
2. The design files SHALL NOT be served by the app and SHALL NOT be imported by any code.

### Requirement 2: Tokens and base styles

**User Story:** As a user, I want every page to look like one product.

#### Acceptance Criteria

1. THE colours, font sizes, corners, touch sizes and layout widths SHALL be the tokens in `HANDOFF.md`, kept in one place as CSS custom properties.
2. Styles SHALL be one global stylesheet for the tokens and base elements, plus one CSS Module next to each component (**proposed**). The existing inline style objects (`companies/ui/styles.ts`, `search/ui/styles.ts`) SHALL be replaced. Reason: hover, focus, `:focus-visible`, `<details>` and the one nav media query cannot be written inline.
3. Barlow and Barlow Condensed SHALL be self-hosted from the `@fontsource/barlow` and `@fontsource/barlow-condensed` packages (**proposed**, two new dependencies), so the `local` profile and Storybook stay offline. Keys and reference codes SHALL use the system monospace font.
4. Inputs SHALL never be below 16px. Fields SHALL be at least 48px tall, main buttons 52 to 56px, and any other target at least 44px.
5. Storybook SHALL load the same global stylesheet and fonts, so the stories look like the app.

### Requirement 3: The shell

**User Story:** As a user on a phone, I want the same header on every page, so that I always know where I am.

#### Acceptance Criteria

1. THE header SHALL be one 56px row: the logo, the nav (Search, Services, Pricing, Developers, List your company) and the actions.
2. Below about 760px, the nav SHALL move to a row under the header that scrolls sideways.
3. A visitor SHALL see "Sign in" and "API key". A signed-in user SHALL see an account button instead of "Sign in" (see gap G3).
4. The account button SHALL open a `<details>` menu with links to the account pages and a "Sign out" button that posts to the existing `logoutAction` (**proposed**).
5. The active nav item SHALL carry `aria-current="page"`.
6. THE account pages (`/keys`, `/usage`, `/billing`, `/company`) SHALL share one tab row: API keys · Usage · Billing · Your company.
7. THE footer SHALL show the logo, the nav links and "© 2026 CargoLinQ", with the year read from the clock when the page renders (**proposed**).
8. THE page `<title>` SHALL be "CargoLinQ" and the favicon SHALL be `favicon.svg` from the handoff.
9. THE header SHALL find out who is looking through `currentPrincipal()` in `src/app/session.ts`, which uses the Auth port and calls no strip.

### Requirement 4: Shared pieces

**User Story:** As a builder, I want the badges, buttons, fields and notices built once.

#### Acceptance Criteria

1. Shared presentational parts (company tag, key state, access badge, button, field, notice, empty state, page title, the cargo and vehicle icons) SHALL live in `src/shared/ui/` (**proposed**), because more than one feature uses them.
2. A status SHALL never rely on colour alone. Verified is solid green with a check, Pending is yellow with a clock, No account is a dashed outline, Suspended is solid black. "Details unknown" and empty states use dashed borders.
3. `Toast` SHALL keep its role and its rule (the server's sentence for a message error, the fixed sentence plus the code for a reference error). It gets the design's look, with the reference code in monospace.
4. Notices SHALL use `role="status"` and errors SHALL use `role="alert"`.
5. Icons SHALL be inline SVG on a 24px grid with a 1.75px stroke, `aria-hidden`, and always next to a word.
6. Prices SHALL be `priceMinor / 100` with grouping, written as `<currency> 1,200` (for example "GHS 1,200"). No price is ever made up.
7. Phone numbers SHALL be `tel:` links 52px tall, and the first one SHALL be yellow.
8. Every shared part SHALL have a story.

### Requirement 5: Restyle the existing screens

**User Story:** As a user, I want each screen to look like the design while it keeps doing what it does now.

#### Acceptance Criteria

1. Search (`/search`, with the AI box), company list, company page, your company, API keys, billing and usage SHALL follow their design file for order, sizes, colours and spacing.
2. Each screen SHALL keep the data, the actions and the exact words of the contract. No strip, step, Server Action or route SHALL change for the restyle alone.
3. Each screen SHALL keep every state in the contract (loading, empty, ready, message error, reference error, and the notices). An error SHALL replace the results area while the filters and the navigation stay usable.
4. Search: the filters SHALL sit in a rail next to the results on wide screens and above them on phones (rail + content flex-wrap). On phones the filters SHALL fold into a `<details>` with a one-line summary of the chosen filters. The heading SHALL show `total` ("23 companies match").
5. Company page: the No account version SHALL show the "no account" statement, the source link with its date, and the dashed "not on file" panel, and SHALL show no vehicles, services or price.
6. API keys: a new or rotated key SHALL appear once, in the yellow panel, with a Copy button. Copy SHALL use the clipboard when a script runs, and the key SHALL stay selectable text when it does not.
7. Usage, which has no design file, SHALL be built from the parts: the month as the page title, the total, and a list of endpoints with counts.
8. Each component SHALL keep one story per end state of its strip, using `okResult` and `errResult`. Stories SHALL be updated wherever markup or props change.

### Requirement 6: Sign in and sign up

**User Story:** As a visitor, I want a short, clear form to get in.

#### Acceptance Criteria

1. `/login` and `/signup` SHALL show one narrow form card: the page title, email, password, the main button, and a link to the other page.
2. An error SHALL show above the form, using `Toast`.
3. The fields, limits, actions and redirect SHALL stay as they are now (contract: platform screens).
4. A signed-in user who opens `/login` or `/signup` SHALL see the form as now (**proposed**: no redirect, so no behaviour changes).

### Requirement 7: Home `/`

**User Story:** As a shipper, I want the front page to let me search straight away.

#### Acceptance Criteria

1. `/` SHALL show the design's home page: the hero, the tag legend, the AI prompt (sign-in note for visitors), the filter form posting to `/search`, the services cards, and the API band.
2. The profile demo page now on `/` SHALL move off the route (see gap G1).
3. "Example results" SHALL show the first 3 cards of `companies.list`, called by the page (**proposed**). When that fails or is empty, the section SHALL be left out (see gap G2).
4. The services cards and the API band are product text, not company data. They SHALL be written in the page.

### Requirement 8: Services, pricing and developers

**User Story:** As a visitor, I want to see what CargoLinQ offers and what it costs before I sign up.

#### Acceptance Criteria

1. `/services` SHALL list the service cards and their access badges, built from the home page cards (handoff: "Not designed").
2. `/pricing` SHALL follow the pricing mode of `pricing-billing.dc.html`: the "On the website" list and the API plans read from the server. "Choose <plan>" SHALL link to `/billing` and "Get a free key" SHALL link to `/keys`. A visitor goes through sign-in first.
3. Plans on `/pricing` SHALL come from a new strip that needs no sign-in (see gap G4), with loading, ready and error states.
4. `/developers` SHALL show the design's API band and link to `/keys`, `/pricing` and the API routes (**proposed**: one short page, no generated API reference).
5. `/services` and `/developers` SHALL live in a new feature `site` (**proposed**) with its own `feature.json`, enabled with `pnpm feature enable site --yes`. `/pricing` belongs to billing (G4) and `/` to search (G2).
6. Every price, seed and test value SHALL be in Ghana cedis (`GHS`, minor unit pesewas). No `NGN` remains in the code.

### Requirement 9: Checks

1. `pnpm check` SHALL pass: conformance, typecheck and tests.
2. `pnpm build-storybook` SHALL build (**proposed**, as a check for this spec only).
3. A Playwright screenshot pass at 375px and 1280px SHALL be taken of each screen in the `local` profile and compared by eye with its design file (**proposed**). The screenshots are not committed.
4. `docs/ui-contract.md` SHALL be updated for the new pages (home, services, pricing, developers) and the shell.

---

## Gaps between the design and the contract

Each is a decision for you. The proposal is what this spec does unless you change it.

| # | Gap | Proposal |
|---|---|---|
| G1 | `/` is now the profile demo page (the `profile` feature from the skeleton). The design puts home there. | Move the profile demo to `/profile` by changing its stub in `profile/feature.json` (reads a fixed demo user, so it stays out of the nav). Or disable the feature. |
| G2 | The home "Example results" show companies. The contract says the UI holds no company data. | Read them from `search.run` with no filters and a limit of 3, as a visitor (saves nothing). Home is a page of the search feature, because it also holds the AI box and the filter form, and features may not import each other. Leave the section out on error or when empty. |
| G3 | The header shows initials ("AK"). The session gives an account id, not a name. | Show a generic account icon with the word "Account". No new strip. |
| G4 | `billing.plan` needs a signed-in user, so a visitor cannot see plans on `/pricing`. | A new strip `billing.offer` with a new step `db.billing.listPlans` (reads `plans` only, no principal), in the billing feature. `/pricing` is a route of the billing feature, not of `site`, because features may not import each other. |
| G5 | The design shows plans "Free / Standard / Business" in GHS. The seed has "Free / Pro" in NGN (`SEED_PLANS`). | **Changed:** everything is in Ghana cedis now. `SEED_PLANS` moves to `GHS` (prices in pesewas), and every test value in `NGN` moves to `GHS`. Plan names stay what the server returns (Free, Pro). Pro's price becomes GHS 99 a month, `priceMinor: 9_900` (confirmed). |
| G6 | The design shows billing status "Past due". The strip returns only `active` or `cancelled`. | Build Active and Cancelled. Leave Past due out until the server has it. |
| G7 | "On the website" says AI search and listing are Free. The handoff asks for this to be confirmed. | Show "Free". You confirm. |
| G8 | Your company: the design has "+ Add another vehicle / service" submit buttons. The contract shows one spare row and no add button. | Keep the contract (one spare row, at least 3 and 2). Leave the add buttons out. Adding them changes the Server Action and is a later spec. |
| G9 | Your company: "Go to the field" next to a field error. The error carries only a sentence, not a field id. | Leave the link out. |
| G10 | The nav has "Developers" and the footer has links that do not exist yet. | Build `/developers` as in requirement 8.4. |
| G11 | Company page "Fetched 12 Nov 2026" and key dates. | Format dates on the server as `D Mon YYYY` in English, UTC. |

## Decisions

Reviewed 2026-12-04: "Go with proposals, except everything should currently be in Ghana cedis, not NGN."

| Item | State | Note |
|---|---|---|
| R1 to R9, every (**proposed**) value | confirmed | |
| G1, G3, G4, G6 to G11 | confirmed | |
| G2 | confirmed, adjusted | `search.run` in place of `companies.list`, for rule R42. Same result for the user. |
| G5 | changed | Ghana cedis everywhere now. Pro at GHS 99 a month (user, 2026-12-04: "Pro can start from 99"). |
