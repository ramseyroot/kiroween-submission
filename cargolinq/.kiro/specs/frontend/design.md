---
created: 2026-12-04
updated: 2026-12-04
---

# Design Document: Frontend, built from the design handoff

## Overview

The work is almost all presentation. One strip and one step are added (`billing.offer`, `db.billing.listPlans`) so a visitor can see plans. One seed value changes currency. Every other strip, step, Server Action and API route stays as it is.

The design files are pictures. Each screen is rebuilt in React with CSS Modules, from the tokens in `HANDOFF.md`, and takes its words from `docs/ui-contract.md`.

## D1. Where things live

```
docs/design/                              the handoff, unchanged (not served, not imported)
src/types/css.d.ts                        lets TypeScript accept *.css and *.module.css imports
src/shared/ui/theme.css                   tokens as custom properties, base elements, layout helpers
src/shared/ui/format.ts (+ .test.ts)      formatMoney, formatDate, formatNumber
src/shared/ui/<Part>/<Part>.tsx           shared parts, each with <Part>.module.css and <Part>.stories.tsx
src/app/layout.tsx                        fonts, theme.css, header, footer, favicon
src/app/icon.svg                          favicon from the handoff (Next serves it as the site icon)
.storybook/preview.ts                     the same fonts and theme.css for every story
src/features/site/                        new feature: /services and /developers
```

`theme.css` is imported in two places only: `src/app/layout.tsx` and `.storybook/preview.ts`. Fonts are imported the same way, from `@fontsource/barlow/{400,600,700}.css` and `@fontsource/barlow-condensed/700.css`.

`next-env.d.ts` is git-ignored and not present when `pnpm check` runs, so `src/types/css.d.ts` declares `*.module.css` (a record of class names) and `*.css` (side effect only). This keeps `tsc --noEmit` clean.

## D2. Tokens (`theme.css`)

```css
:root {
  --black:#111511; --yellow:#FFC72C; --green:#0B5D3B; --green-tint:#DCEBE2;
  --red:#B42318; --red-tint:#FDECEA; --panel:#F1F4F2; --border:#D5DDD8;
  --text:#2C332E; --muted:#4B524D; --price-tint:#FFF4D1; --white:#FFFFFF;
  --font-body:"Barlow", system-ui, sans-serif;
  --font-display:"Barlow Condensed", "Barlow", system-ui, sans-serif;
  --font-mono:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --r-badge:4px; --r-field:6px; --r-card:8px; --bw:2px;
  --touch:44px; --field:48px; --main:54px; --header:56px;
  --container:1280px; --gutter:clamp(16px, 4%, 24px);
}
```

Base rules: `box-sizing: border-box`; `body` in `--font-body` 16px `--text`; inputs and selects at 16px; `:focus-visible` with a 3px `--black` outline and 2px offset; links in `--green`. Layout helpers, the only global classes:

| Class | Rule |
|---|---|
| `.container` | `max-width: var(--container); margin-inline: auto; padding-inline: var(--gutter)` |
| `.page` | `.container` plus top padding 16px rising to 24px (`clamp`) and bottom 48px |
| `.split` | `display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start` |
| `.rail` / `.content` | `flex: 1 1 280px` / `flex: 999 1 560px; min-width: 0` |
| `.grid` | `display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr))` |
| `.visually-hidden` | the usual off-screen rule |

Everything else is scoped in the component's CSS Module.

## D3. Shared parts (`src/shared/ui/`)

Every part receives plain data, imports no strip, and has a story file.

| Part | Props | Notes |
|---|---|---|
| `Logo` | `size: "full" \| "small"`, `mono?` | Inline SVG from `logo/*.svg`. Wrapped in a link to `/` by the header. |
| `Icon` | `name` (check, clock, truck, van, pickup, motorbike, trailer, drugs, food, tyres, general, phone, mail, key, arrow, copy, external, user), `size?` | 24px grid, 1.75px stroke, `aria-hidden`. |
| `Badge` | `kind: "tag" \| "key" \| "access"`, `value` | Tag: Verified (solid green + check), Pending (yellow + clock), No account (dashed), Suspended (solid black). Key: Active, Expired, Revoked. Access: Web, API, Free, Sign in, Paid plans, Coming soon (dashed). The word is always shown. |
| `Button`, `ButtonLink` | `variant: "main" \| "second" \| "quiet" \| "danger"`, `type?`, `href?`, native props | Main is yellow with black text, 54px. Second is black, 48px. Quiet is outlined. Danger is red outline (Revoke only). |
| `Field` | `label`, `help?`, `error?`, `children` (the control) | Wraps a `<label>`, a 48px control, help in 13px muted. Controls use the module's `.control` class, exported as `fieldControl`. |
| `Notice` | `tone: "info" \| "ai" \| "warn"`, `children` | `role="status"`. Green tint for ai and info, panel with a dashed border for warn. |
| `Toast` (existing) | `display` | Restyled only. Message error: the sentence. Reference error: the fixed sentence, a line break, "Reference:" and the code in `--font-mono`. `role="alert"` kept. The text is still built from `displayText` parts, so no message leaks. |
| `EmptyState` | `title`, `children?`, `action?` | Dashed border, panel background. |
| `PageTitle` | `title`, `lead?`, `aside?` | Condensed 700, `clamp(32px, 6vw, 44px)`. |
| `CompanyCard` | `card: CardView` | One card for both lists. `CardView` is declared here structurally (`id, name, city, region, tag, cargoTypes, vehicleTypes, details`), so the companies and search `Card` types fit it without a shared import. "Details unknown" uses a dashed box. |
| `ServiceCards` | `services: readonly ServiceInfo[]` | The product cards (home and `/services`). The list itself (`SERVICES`) is product text kept in this folder, not company data. |
| `AccountTabs` | `current: "keys" \| "usage" \| "billing" \| "company"` | A `<nav aria-label="Your account">` with four links; the current one has `aria-current="page"`. Scrolls sideways on narrow screens. |
| `SiteHeader` | `signedIn: boolean`, `logout: (formData) => void` | 56px green bar. Logo, `NavLinks`, then actions. Visitor: "Sign in" (link) and "API key" (yellow link to `/keys`). Signed in: "API key" and a `<details>` account menu (icon + "Account") with the four account links and a sign-out form posting to `logout`. |
| `NavLinks` | none | `"use client"`. Reads `usePathname()` and sets `aria-current="page"` on the matching item. Below 760px (the one media query) the nav moves under the bar and scrolls sideways. |
| `SiteFooter` | `year: number` | Black band, mono logo, links, "© {year} CargoLinQ". |

`format.ts`, pure and tested:

- `formatMoney(priceMinor, currency)`: `"GHS 1,200"`. Whole amounts show no decimals, other amounts show two (`"GHS 12.50"`). Grouping uses `Intl.NumberFormat("en-GB")`.
- `formatDate(iso)`: `"12 Nov 2026"`, UTC, English month names. Not a date: returns the input unchanged.
- `formatNumber(n)`: `"7,000"`.

## D4. The shell (`src/app/layout.tsx`)

```tsx
export const metadata = { title: "CargoLinQ" };
export default async function RootLayout({ children }) {
  const principal = await currentPrincipal();          // Auth port, no strip (R3.9)
  return (
    <html lang="en"><body>
      <SiteHeader signedIn={principal.kind !== "anonymous"} logout={logoutAction} />
      {children}
      <SiteFooter year={new Date().getUTCFullYear()} />
    </body></html>
  );
}
```

`logoutAction` is imported from the accounts feature's `actions.ts`. `src/app/` may import features (the route stubs already do). Reading the cookie makes every route dynamic, which they already are (each page calls `connection()`).

Each feature page wraps its body in `<main className="page">`. The four account pages put `<AccountTabs current=… />` above their `PageTitle`.

## D5. Screens

| Route | Owner | Strips | What changes |
|---|---|---|---|
| `/` | search (new `HomePage` in `page.tsx`) | `search.run` with no filters, `limit: 3`, `accountId: null` | New. Hero, tag legend, `AiEditor`, `FilterForm` (variant `home`: cargo as icon tiles of radio inputs, one "Find carriers" button), example results (shared `CompanyCard`, left out unless `ready`), `ServiceCards`, API band. |
| `/search` | search | `search.run`, `search.ai` | Restyle. `PageTitle` "Find carriers" with "{total} companies match · Verified first, then by name" when ready. Notices above. `.split`: rail = AI box + `FilterForm` (variant `rail`, inside `<details open>`; on phones closed by default, summary shows the chosen filters, e.g. "Food · Truck · 2,000 kg+ · Ashanti"), content = `SearchResults`. Empty: `EmptyState` with "Clear all filters" link to `/search`. Error replaces content only. Paging: "Showing the first {n} of {total}" and "Next page →". |
| `/companies` | companies | `companies.list` | Restyle with `PageTitle`, `.grid` of shared `CompanyCard`, `EmptyState`, paging as search. |
| `/companies/<id>` | companies | `companies.get` | Restyle as `company.dc.html`: back link, name + `Badge`, place line; No account statement panel with source link and `formatDate(fetchedAt)`; contact card with `tel:` links (first yellow, 52px) and email; vehicles grid with icon, `formatNumber(kg)` kg, volume or "Volume not given", "Refrigerated" chip; services with cargo chips, regions, price in a `--price-tint` box headed "Price, as set by the company". No account: dashed "Vehicles, services and prices are not on file" panel. |
| `/company` | companies | `companies.mine`, `companies.save` | Restyle as `your-company.dc.html`: numbered sections (1 Company, 2 Contact, 3 Vehicles, 4 Services and prices), `Field`s with the contract's help text, service regions as a `<details>` of checkboxes (same `name`, so the Server Action reads the same values; see D7), save bar with "Save company" and the note. Visitor and locked states as designed. No add buttons (G8), no "Go to the field" (G9). |
| `/keys` | api-keys | `keys.list`, `keys.create`, `keys.revoke`, `keys.rotate` | Restyle as `keys.dc.html`: new-key yellow panel (the key in mono, `Copy key` button, "I have saved it, hide the key" which reloads `/keys`), create form, key rows with `Badge`, Rotate (quiet) and Revoke (danger), dashed empty state. |
| `/billing` | billing | `billing.plan`, `billing.checkout`, `billing.cancel` | Restyle as the billing mode: "Your plan" card with status (Active or Cancelled, G6), "Change plan" grid of `PlanCard`s, "Cancel subscription". |
| `/pricing` | billing (new `PricingPage`) | `billing.offer` (new) | New. Pricing mode: lead text, "On the website" list (product text: Search carriers · No sign-in · Free; AI cargo search · Sign in · daily limit · Free; List your company · Sign in · Free), "API plans" grid of `PlanCard`s. Free: "Get a free key" → `/keys`. Others: "Choose {name}" → `/billing`. |
| `/usage` | usage | `usage.month` | Restyle from parts: `PageTitle` = month as "December 2026", a total figure, a list of endpoint rows with counts, dashed empty state. |
| `/login`, `/signup` | accounts | `accounts.login`, `accounts.signup` | Restyle: one card, max 420px, centred. `Toast` above the fields. Main button full width. |
| `/services` | site (new) | none | `PageTitle` "Services" and `ServiceCards`. |
| `/developers` | site (new) | none | `PageTitle` "Developers", the API band (curl sample with the request host taken from nothing: it shows `/api/v1/search?cargo=food&region=Ashanti` as a relative path), a list of the routes (`GET /api/v1/search`, `POST /api/v1/search/ai`, `GET /api/v1/companies`, `GET /api/v1/companies/{id}`, `GET /api/v1/me`), links to `/keys` and `/pricing`. |
| `/profile` | profile | `profile.view`, `profile.save` | Moved from `/` (G1). Not restyled beyond the shell. Not in the nav. |
| `/billing/fake-checkout` | billing | as now | Not restyled beyond the shell. |

`PlanCard` (`src/features/billing/ui/PlanCard/`) is used by `/billing` and `/pricing`, both in the billing feature. Props: `plan`, `current: boolean`, `action: { kind: "link", href, text } | { kind: "choose" }`. Its price line is `formatMoney(plan.priceMinor, plan.currency) / month`, the limits use `formatNumber`, and the features are listed as given.

## D6. New strip: `billing.offer`

```ts
export const offer = defineStrip({
  name: "billing.offer",
  budget: { reads: ["plans"], writes: [], storage: [] },
  steps: [listPlans],
  invalidates: [],
  routing: { "db.billing.listPlans": { network: "retry:2" }, "*": "abort" },
});
```

`db.billing.listPlans`: input `z.object({})`, output `z.object({ plans: z.array(PlanSchema) })`, permissions `reads: ["plans"]`, errors `network`, `unexpected`. It lists up to 200 plans and sorts them by `priceMinor`, the same way `currentPlan` does. No principal, so a visitor can call it. End states: success (possibly an empty list, shown as the empty state "No plans are on offer yet."), internal error (reference).

Tests: the step on the in-memory adapter (sorted, empty, database failure), the strip end states.

## D7. Form compatibility

The restyled forms must send the same field names, so no Server Action changes:

- Search filters: `cargo`, `vehicle`, `minKg`, `region` (GET `/search`). The home tiles are `<input type="radio" name="cargo">`, with an "Any" tile of value `""`.
- Company form: `name`, `phones`, `email`, `address`, `city`, `region`, `vehicleRows`, `serviceRows`, `vehicleType{i}`, `vehicleCapacity{i}`, `vehicleVolume{i}`, `vehicleCold{i}`, `serviceCargo{i}` (repeated), `serviceRegions{i}` (repeated), `servicePrice{i}`. The service regions change from a multiple `<select>` to checkboxes with the same name; `FormData.getAll("serviceRegions0")` returns the same list either way. `companies/form.ts` is read to confirm before the change.
- Phones become a `<textarea>` (the contract allows commas or line breaks).
- Keys, billing and auth keep their current names.

## D8. Ghana cedis

- `SEED_PLANS`: `currency: "GHS"`, comment "Prices are in pesewas". Free stays 0. Pro: `priceMinor: 9_900` (GHS 99), confirmed.
- Test values `NGN` → `GHS` in the billing strip test and the payment adapter tests. The invalid-currency cases in the payments contract test (`"ngn"`, `"NAIRA"`) become `"ghs"` and `"CEDI"`, so they test the same rule.
- The billing strip test value `500_000` that stands for Pro's price becomes `9_900`.
- The seed only creates missing plans, so a database seeded before this change keeps `NGN`. `local` uses the in-memory database and starts fresh. For `dev`, the change shows only after the plan rows are removed. This is noted in `progress.md`, and nothing deletes data.

## D9. Stories

- Every shared part: one story per visual variant (each badge value, each button variant, notice tones, header signed in and visitor).
- Each feature component that shows a strip: loading, success, empty (where the strip has one), user error and internal error, built with `okResult` / `errResult` and `toPublicResult` / `viewStateOf`, as the existing stories do.
- New: `PlanCard`, `PricingPlans` (`billing.offer` states), `Home` example results (`search.run` states), `SiteHeader`, `SiteFooter`, `AccountTabs`.
- Stories for removed components are removed with them (`ResultCard` had none; `companies/CompanyCard` has one, replaced by the shared `CompanyCard` story).

## D10. Checking the result

1. `pnpm check` (conformance, typecheck, tests), on Node 24.
2. `pnpm build-storybook`.
3. `pnpm build`, then `pnpm start:local`, then a Playwright script in the scratchpad that opens each route at 375×812 and 1280×900 (deviceScaleFactor 1) as a visitor and as the demo account, and saves screenshots there. I compare them with the design files and fix what differs. The screenshots are not committed.
4. Accessibility spot checks in the same script: one `h1` per page, every input has a label, `aria-current` on the nav, no horizontal scroll at 375px.

## D11. Risks

| Risk | Handling |
|---|---|
| CSS Modules in Storybook (`@storybook/nextjs-vite`) | Vite supports them natively. Checked in task 1 with the Toast story. |
| `usePathname` in Storybook | The Next framework for Storybook provides a router mock. If it does not, `NavLinks` takes an optional `pathname` prop that stories pass. |
| A restyled form drops a field | D7, and the existing strip tests for `companies.save` and `search.run` are unchanged, so a broken name shows up in the Playwright save and search runs. |
| Layout and every page become slower by one session lookup | One Auth-port read per request, as the account pages already do. |
