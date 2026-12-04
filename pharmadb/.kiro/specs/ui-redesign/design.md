---
created: 2026-12-04
updated: 2026-12-04
---

# Design: PharmaDB UI redesign (F6)

Implements `requirements.md`. Source of the look: the PharmaDB UI design spec of 4 Dec 2026 and `docs/ui-brief.md`.

## 1. Facts from the code

- The root layout `src/app/layout.tsx` holds the whole design C style sheet as one string (`GLOBAL_CSS`) with colour variables, plus the header and footer markup. No CSS framework and no CSS files. Components use class names from that sheet, or inline styles.
- `products` owns `/`, `/ng`, `/gh` and the search endpoints. `CheckPage` is a client component that calls `/api/v1/public/search` and keeps the search in the address. Its decisions are in `ui/check-view.ts`, which has tests.
- `check-view.ts` `Hit` has no `fetchedAt`, `ingredients`, `matchedOn` or `score`. The API returns them.
- `badgesOf` still adds "Source certificate not verified".
- Keys, Usage, Billing, Log in and Sign up pages render their own `<main>` inside the layout's `<main>`, which is invalid HTML. Their components use inline light colours (for example `#b54708`) that ignore dark mode.
- `usage.month` reads only the current month (`monthOf(ctx.clock.now())`). Its input is `{ principal }`. Steps may not be widened (R17).
- `billing.plan` needs a signed-in principal. No strip lists the plans for a guest.
- Plans are seeded in NGN (`SEED_PLANS`: Free 0, Pro 500,000 minor units). The subscription view holds `status`, `reference` and `planId`, but no period dates.
- The plan limits reach the API pipeline through the `limitsFor` hook that `src/app/api.ts` builds from the features. The usage feature cannot import billing (R42).
- The anonymous limit is `ANONYMOUS_RULE` (20 a minute) in `src/lib/http.ts`.
- `src/shared/ui/` already has `KiroLogo`, `Toast` and `view-state.ts`. Storybook loads `src/**/*.stories.tsx`.

## 2. Layout of the work

```
public/fonts/                         IBM Plex Sans 400/500/600/700 and Mono 400/500, latin woff2, with OFL.txt
src/app/
  layout.tsx                          shell: <style> from shared theme, <Header>, <main>, <Footer>
  limits.ts                           planLimits(principal): the limitsFor hook for one account, for the usage stub
  page.tsx, check/page.tsx, services/page.tsx, pricing/page.tsx   one-line stubs, written by `pnpm feature enable`
  sitemap.ts, robots.ts               new paths
  icon.svg, apple-icon.png            app icon from the logo
src/shared/
  countries.ts                        COUNTRIES list: code, name, register, site, flag bands and direction
  ui/theme.ts                         THEME_CSS: tokens, fonts, base elements, utility classes
  ui/Logo/Logo.tsx (+ stories)        mark and lockup, size-aware stroke
  ui/Header/Header.tsx (+ stories)    guest and signed-in, phone menu with <details>
  ui/Footer/Footer.tsx (+ stories)
  ui/AccountMenu/AccountMenu.tsx (+ stories)
  ui/CountryPicker/CountryPicker.tsx (+ stories)   tiles and compact chips, from COUNTRIES
  ui/StatusBadge/StatusBadge.tsx (+ stories)       shape-coded badge and category tag
  ui/shell-view.ts (+ test)           nav items for guest and signed in, active link, footer groups
src/features/site/                    new feature: Landing, API & services, Docs (no data, no strips)
  feature.json, feature.ts, index.ts, page.tsx
  ui/site-view.ts (+ test)            services list, principles, pricing preview, curl example, redirect rule
  ui/Landing/Landing.tsx (+ stories)
  ui/QuickCheck/QuickCheck.tsx (+ stories)
  ui/ServicesList/ServicesList.tsx (+ stories)
src/features/products/
  page.tsx                            CheckPage at /check, NigeriaPage, GhanaPage
  ui/check-view.ts (+ test)           changed: see section 5
  ui/CheckPage/CheckPage.tsx          Check (no search) and Results (with search)
  ui/CheckPage/ResultCard.tsx         new card
  ui/CheckPage/ResultsStates.tsx      not found, 429 with wait bar, errors
  ui/CheckPage/CheckGuide.tsx         Registers we read, Reading a result, An empty result is not a verdict
  ui/CheckPage/*.stories.tsx
src/features/billing/
  steps/db/billing.listPlans.ts, strips/billing.offer.strip.ts (+ test)
  page.tsx                            + PricingPage
  ui/billing-view.ts (+ test)         price text, currency note, plan table rows, cancel text
  ui/CurrencySwitch/, ui/PricingTable/, ui/BillingPanel/ (+ stories)
src/features/usage/
  steps/pure/usage.parseMonth.ts, steps/db/usage.listMonthOf.ts, strips/usage.monthOf.strip.ts (+ tests)
  page.tsx                            month from the address, limits from the stub
  ui/usage-view.ts (+ test)           percent, left, reset date, total row, month list
  ui/UsagePanel/ (+ stories)
src/features/api-keys/ui/KeysPortal/, ui/keys-view.ts (+ test)
src/features/accounts/ui/AuthForm/    restyle
tests/e2e/ui-copy.test.ts             limits shown match the seed, no banned words in view output
```

## 3. Theme

`src/shared/ui/theme.ts` exports `THEME_CSS`, a string the layout puts in one `<style>`, the same way it does today. It holds:

- `@font-face` for the six Plex files in `/fonts/`, `font-display: swap`.
- `:root` with the ten tokens as `--bg`, `--surface`, `--sunk`, `--ink`, `--ink2`, `--ink3`, `--rule`, `--accent`, `--danger`, `--code`, plus `--on-ink` (text on ink, the bg value) and `--code-fg`. A `prefers-color-scheme: dark` block swaps them all.
- Base: box sizing, body font and background, links in `--accent`, focus ring 3 px `--accent`, 44 px minimum on `button`, `a.btn` and inputs.
- Classes used by many components: `.wrap` (max 1200 px, 16 to 24 px padding), `.section` (32 to 56 px), `.rule` (1 px `--rule` lines), `.mono`, `.label` (mono, 12 px, uppercase, `--ink3`), `.btn` / `.btn-primary` (ink fill, `--on-ink` text) / `.btn-ghost`, `.btn-danger`, `.field`, `.chip`, `.table-box` (`overflow-x: auto` for wide tables), `.code` (code block), `.sr`.
- Every background class sets its text colour too.

Fonts: the latin subsets of Plex from the `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono` packages are copied once into `public/fonts/`, with the OFL licence. The packages are not runtime dependencies. Six files, about 120 KB in total, so first paint stays fast on phones.

## 4. Shared components

| Component | Props | Notes |
|---|---|---|
| `Logo` | `size`, `variant: "mark" \| "lockup"` | Stroke `size <= 24 ? 3 : size <= 32 ? 2.5 : 2`, square grows at small sizes. `currentColor`, so it follows `--ink`. |
| `Header` | `signedIn`, `active` (path) | Server component. Links from `navItems(signedIn)`. Phone: `<details>` menu (no JS), Get API key stays outside the menu. Signed in: the account button opens a `<details>` menu with API keys, Usage, Billing and a Log out form posting to `/logout`. |
| `Footer` | none | Groups from `footerGroups()`; registers from `COUNTRIES`. Kiro logo from `KiroLogo`. |
| `AccountMenu` | `active`, `plan?` | Desktop side list with the current plan box. Phone tab row that scrolls inside its own box. |
| `CountryPicker` | `value`, `onChange`, `variant: "tiles" \| "chips"`, `name` | Radio group (keyboard arrows work). Flag swatch is the one allowed fixed colour. |
| `StatusBadge` | `status`, `category?` | Shape from `badgeShape(status)`. Withdrawn uses `text-decoration: line-through`. |

`shell-view.ts`: `navItems(signedIn)`, `isActive(path, href)`, `footerGroups()`, `SOURCE_ERRORS_NOTE` (the one wording of rule 1.6), `MISS_TEXT` is not here (products owns it).

The layout reads the session cookie name from `src/shared/session.ts` with `cookies()` and passes `signedIn` to `Header`. It does not call the Auth port. A stale cookie shows the signed-in header, and the developer page then shows its not-signed-in message. The layout cannot read the path, so `Header` marks the active link on the client with a small `ActiveLink` client component (`src/shared/ui/Header/ActiveLink.tsx`) that uses `usePathname`.

## 5. Products: Check and Results

**Routes.** `products` gives up `/` and takes `/check`. Its `feature.json` changes the `src/app/page.tsx` stub to `src/app/check/page.tsx`. `site` takes `/`. `/ng` and `/gh` stay with products.

**check-view.ts changes:**
- `Hit` gains `ingredients`, `fetchedAt`, `matchedOn`, `score` (the API fields).
- `COUNTRY_CHOICES` comes from `src/shared/countries.ts`.
- `badgesOf` is replaced by `badgeShape(status)` (`solid`, `outline`, `struck`, `dashed`), `statusLabel(status)` and `categoryLabel(category)`. No certificate badge.
- `pageUrl` returns `/check?...`. `parsePageParams` also reads `category` (one of the five, else none).
- `searchUrl` adds `category` when set.
- New: `readTime(fetchedAt)` gives "Read 3 Dec 2026, 14:10 UTC" (UTC, 24 h). `matchLabel(matchedOn)` maps `regNo` to "registration number", `name` to "product name", `synonym` to "common name", `ingredients` to "ingredient" and `alias` to "brand or alias". `summaryLine(n, country)` gives "4 results in the Ghana FDA register". `otherCountry(country)`. `MISS_TEXT` is the fixed miss wording. `EXAMPLES` gains hints.
- `errorText` stays. A new `retryState(seconds, now)` drives the wait bar.

**CheckPage** keeps its fetch, address and back-button logic. With no query it shows Check: `CountryPicker` tiles, the field labelled "Search the <register> register", Check button, examples, then `CheckGuide`. With a query it shows Results: a top bar (chips, field, button), the sidebar (category filter as links that keep the address, register box with `SOURCE_ERRORS_NOTE`), the summary line with Copy link (`navigator.clipboard`, falls back to selecting the text), the cards, then the end note. On phones the sidebar goes above the list and the categories become a horizontal row of buttons.

**ResultsStates**: `NotFound` (MISS_TEXT, buttons to the NAFDAC and Ghana FDA sites, three search tips, "Try the <other> register" link), `RateLimited` (message, wait bar counting down each second, Try again disabled until 0), `ErrorNote` (no network, 5xx, 400).

**ResultCard**: header row with category tag and `StatusBadge`, name (`h3`), common name or ingredients, facts as a `dl` with the registration number in mono, and the source strip on `--sunk`: register link (new tab), read time, "Matched on <label>".

**Landing redirect**: `site`'s Landing page reads `searchParams`. When `q` or `country` is present it calls `redirect(legacyCheckUrl(params))` from `site-view.ts`, which builds the same address under `/check`.

**JSON-LD** moves to the Landing page, with `urlTemplate: "/check?q={search_term_string}"`.

## 6. Site feature (Landing, API & services)

A feature with no collections, steps or strips. `feature.ts` is `defineFeature({ name: "site", collections: [] })`. Routes: `/` (`LandingPage`), `/services` (`ServicesPage`), `/docs` (`DocsPage`, section 10a).

`site-view.ts` holds the static content as data:
- `SERVICES`: Register check (web), Public search API, Product lookup API, each with name, live, description, endpoint, gives, gets, access, limit, href.
- `PRINCIPLES`: the four principles.
- `PLAN_PREVIEW`: Free 60/min, 1,000/month; Pro 600/min, 100,000/month.
- `CURL_EXAMPLE` and `JSON_EXAMPLE` for the lookup (`Authorization: Bearer`, domain from `siteUrl()`).

This is static copy, so it can drift from the billing seed and the anonymous rule. `tests/e2e/ui-copy.test.ts` imports `SEED_PLANS`, `ANONYMOUS_RULE` (exported for the test, see the change plan) and `site-view.ts`, and fails when they differ. Tests may import several features; features may not.

`QuickCheck` is a plain `<form method="get" action="/check">` with `CountryPicker` chips and the field, so it works without JavaScript and does not import products.

## 7. Billing: Pricing and Billing

**New read strip** `billing.offer`: one new step `db.billing.listPlans` (`input: {}`, `output: { plans: Plan[] }`, reads `plans`, sorted by price). No principal, so guests can see Pricing. Distinct from `db.billing.currentPlan`, which needs a signed-in account and also reads subscriptions.

`billing-view.ts`:
- `CURRENCIES = ["USD", "NGN", "GHS"]`, `parseCurrency(param)` (default USD).
- `priceText(plan, currency)`: "$0" for free plans. For a priced plan in its own stored currency, the formatted stored price. Otherwise "[USD price]" (until a USD price exists) or, for NGN and GHS, the USD text plus "Converted from USD" note text. It never invents a rate.
- `planRows(plans, anonymous)`: the rows of the brief's table. "Requests per month" for No key is "Not set".
- `cancelText()`: "Your limits drop to Free at the end of the current billing period."
- `planAction(current, plan)`: "Current plan", "Upgrade", "Switch".

The currency switch is a row of links (`?currency=GHS`), so it works without JavaScript and keeps the address.

`PricingPage` (public): heading with `CurrencySwitch`, `PricingTable`, the two answers. `BillingPage` (signed in): `AccountMenu`, `CurrencySwitch`, current-plan panel (name, per minute, per month; next charge only when provided), plan cards from `available`, Cancel Pro section only when the plan is `pro` and the subscription is active. Checkout keeps the current action.

## 8. Usage

**New read strip** `usage.monthOf`: steps `pure.usage.parseMonth` (new: `{ principal, month }`, checks `^\d{4}-(0[1-9]|1[0-2])$` and not after the current month; validation error "Choose a month like 2026-12."), `db.usage.listMonthOf` (new: `{ principal, month }` to `{ month, rows }`, same rows as `db.usage.listMonth`), `pure.usage.summarize` (reuse: its input is `{ month, rows }`, which `listMonthOf` returns exactly). `usage.month` is unchanged, because the API quota uses it.

Distinct from: `db.usage.listMonth` reads the clock's month and takes no month. Changing it would widen its input (R17) and touch the quota path.

**Plan limit.** The usage stub passes `limits` from `planLimits(principal)` in `src/app/limits.ts`, which calls the same `limitsFor` hook `src/app/api.ts` already builds. The app composes features. The usage feature receives a number, not a billing import. Without a limit (not signed in, or the hook fails) the panel shows the total without a bar.

`usage-view.ts`: `percentUsed(total, limit)` (0 to 100, one decimal, capped), `requestsLeft`, `resetDate(month)` ("1 Jan 2027"), `monthOptions(now, n)` (the last 12 months), `totalRow(byEndpoint)`, `endpointLabel`.

The usage stub keeps its shape but becomes three lines: principal, limits, month from `searchParams`. This is the one stub that is not a single re-export, the same as today's `/keys`, `/usage` and `/billing` stubs, which already pass the principal.

## 9. API keys

`keys-view.ts`: `EXPIRY_CHOICES` (30, 90, 365, custom, never), `expiryDays(choice, custom)`, `stateBadge(state)`, `dateText(iso | null)` ("—" for none). `KeysPortal`: show-once panel (key in mono, Copy key, warning, "I have saved it" hides it with local state), create form (name, expiry radios, custom number shown only for custom), keys as a table inside `.table-box` on desktop and stacked rows on phones. Revoke uses `.btn-danger` and asks for confirmation with a second click ("Revoke? Yes").

## 10. Accounts: Log in, Sign up, Log out

`auth-view.ts` (new, tested) holds the texts per mode: title, intro, button, busy text, the link to the other page, the password rule, and the side panel's three points.

`AuthForm` keeps its Server Action and Result props. New layout: a grid with the form panel (surface, rule border) and, from 900 px, the side panel (sunk). The form has email and password fields with labels above, the password rule under the field on Sign up, a `PasswordField` client part with Show / Hide (`aria-pressed`, toggles `type`), the error block (`role="alert"`, id referenced by the form's `aria-describedby`), the primary button with the busy text, and the link to the other page. Sign up also links to `/check` ("Checking a product? No account needed.").

`actions.ts`: on success, `redirect("/keys")` instead of `redirect("/")`.

Log out: a new route `POST /logout` owned by accounts (`src/features/accounts/logout.ts` exports `handleLogout(request)`, stub `src/app/logout/route.ts`). It runs the `accounts.logout` strip with the cookie's token, deletes the cookie and answers 303 to `/login`. The shared `Header` renders `<form method="post" action="/logout">`, so it needs no import from accounts. The existing `logoutAction` stays for any caller.

Pages stop rendering `<main>`.

## 10a. Docs page

Owned by `site`, route `/docs`. `docs-view.ts` (new, tested) holds the sections as data: id, title, paragraphs, code blocks, tables. `DocsPage` renders a two-column layout from 900 px (sticky side index, content), one column on phones with the index as a list at the top. Limits come from the same constants as API & services, so the copy test covers them.

## 10b. Not found and error pages

`src/app/not-found.tsx` and `src/app/error.tsx` (client, `reset()` for Try again), each a few lines of markup inside the shell, using shared classes. They live in `src/app` because they belong to the whole site, not a feature.

## 11. Stories and visual check

Every component in sections 4 to 10 has a stories file with the states of requirement 13. Stories wrap components in a decorator that adds `THEME_CSS`, so tokens and fonts apply. A `.storybook/preview.tsx` file adds that decorator once for all stories.

Visual check (task 15): start `pnpm storybook`, then a Playwright script (in the scratchpad, not committed) opens each story at 360 by 800 and 1280 by 900, with `colorScheme` light and dark, takes a screenshot, and fails on any sideways scroll (`scrollWidth > clientWidth`). The screenshots are read and the findings are fixed before the task ends.

## 12. Tests

- Table tests for `shell-view`, `site-view`, `docs-view`, `check-view`, `billing-view`, `usage-view`, `keys-view`, `auth-view`. Each has a row asserting that no output contains a banned word.
- Strip tests for `billing.offer` and `usage.monthOf` on the in-memory adapter: a guest sees plans; a bad month gives the validation toast; a past month returns its rows; a month after now is refused.
- `tests/e2e/ui-copy.test.ts`: copy matches the seed and the anonymous rule.
- Task 16 builds with `pnpm build:vinext`, runs the Worker, fetches every page, and checks: one `<main>`, one `<h1>`, the footer wording and the Kiro link, the legacy redirect, and no "certificate" text.

## 13. Risks

1. **Fonts in the Worker bundle.** Files in `public/` are served as static assets by vinext on Workers (the Open Graph PNG already works this way). If not, the fonts fall back to system fonts and the risk is only visual.
2. **Route move.** `pnpm feature enable` writes stubs from manifests. Moving `/` from products to site needs the products stub changed first, then `site` enabled. R44 catches a mismatch.
3. **Copy drift.** Static limits in `site` can drift from the data. The e2e test catches it.
4. **Client active link.** `usePathname` in vinext: the client component path works (CheckPage). If `usePathname` is missing, the layout passes no active link and the header is still usable.
5. **Many edits.** This spec edits many existing UI files. Each task lists them, and tasks run one at a time.

## Open

1. Anything in `requirements.md` marked proposed.
2. The open items of `docs/ui-brief.md` section 12, which this spec shows as placeholders.
