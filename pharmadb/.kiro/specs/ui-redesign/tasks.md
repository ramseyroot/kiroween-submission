---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: PharmaDB UI redesign (F6)

All tasks run one at a time in the main tree, in order. No sub-agents and no worktrees: most tasks edit existing files, and the new files build on each other.

Every task: append a `started` row to `progress.md` (UTC time from `date -u`). On finish: tick it, append a `done` row with commit `this`, and commit as `task(ui-redesign/<id>): <title>`.

Each task runs `pnpm typecheck`, `pnpm conformance` and its own tests. The full `pnpm check` runs at tasks 5, 8, 12, 14 and 17. A task that adds a component also looks at its stories at 360 px and 1280 px, light and dark, before it is ticked. Task 16 does the full pass.

The deploy is not part of this spec. It is done only when the user asks.

- [x] 1. Theme, fonts and the story decorator
  - Mode: sequential
  - Writes: src/shared/ui/theme.ts, public/fonts/ibm-plex-sans-400.woff2, public/fonts/ibm-plex-sans-500.woff2, public/fonts/ibm-plex-sans-600.woff2, public/fonts/ibm-plex-sans-700.woff2, public/fonts/ibm-plex-mono-400.woff2, public/fonts/ibm-plex-mono-500.woff2, public/fonts/OFL.txt, .storybook/preview.tsx, .storybook/main.ts, .storybook/vite.config.ts, src/shared/ui/Toast/Toast.tsx
  - `THEME_CSS` with the ten tokens (light and dark), `@font-face`, base styles and shared classes. Copy the latin Plex files from the `@fontsource` packages (installed to a scratch folder, not added to `package.json`). The Storybook decorator injects `THEME_CSS`. Toast uses tokens.
  - _Requirements: 2.1 to 2.4, 2.7, 2.8_

- [x] 2. Logo, header, footer and the layout
  - Mode: sequential
  - Writes: src/shared/countries.ts, src/shared/ui/Logo/Logo.tsx, src/shared/ui/Logo/Logo.stories.tsx, src/shared/ui/Header/Header.tsx, src/shared/ui/Header/ActiveLink.tsx, src/shared/ui/Header/Header.stories.tsx, src/shared/ui/Footer/Footer.tsx, src/shared/ui/Footer/Footer.stories.tsx, src/shared/ui/shell-view.ts, src/shared/ui/shell-view.test.ts, src/app/layout.tsx, src/app/icon.svg, src/app/apple-icon.png
  - Mark and lockup with size-aware stroke. Header guest and signed in, phone `<details>` menu, active link. Footer with groups, source-errors note, "Not medical advice" and "Made with Kiro". Layout reads the session cookie for `signedIn`. Icons from the mark.
  - _Requirements: 3.1 to 3.5, 4.1 to 4.7, 1.6_

- [x] 3. Shared parts: countries, status badge, country picker, account menu
  - Mode: sequential
  - Writes: src/shared/ui/StatusBadge/StatusBadge.tsx, src/shared/ui/StatusBadge/StatusBadge.stories.tsx, src/shared/ui/CountryPicker/CountryPicker.tsx, src/shared/ui/CountryPicker/CountryPicker.stories.tsx, src/shared/ui/AccountMenu/AccountMenu.tsx, src/shared/ui/AccountMenu/AccountMenu.stories.tsx
  - `COUNTRIES` with flag bands and direction. Badge shapes. Tiles and chips as a radio group. Account menu: desktop list with plan box, phone tab row.
  - _Requirements: 2.5, 2.6, 1.8, 9.1_

- [x] 4. Read strip billing.offer
  - Mode: sequential
  - Writes: src/features/billing/steps/db/billing.listPlans.ts, src/features/billing/strips/billing.offer.strip.ts, src/features/billing/strips/billing.offer.strip.test.ts, docs/generated/catalog.md, docs/generated/catalog.json
  - New step and strip, tests on the in-memory adapter (a guest sees both plans, sorted by price). `pnpm conformance --write-catalog`.
  - _Requirements: 8.5_

- [x] 5. Read strip usage.monthOf
  - Mode: sequential
  - Writes: src/features/usage/steps/pure/usage.parseMonth.ts, src/features/usage/steps/pure/usage.parseMonth.test.ts, src/features/usage/steps/db/usage.listMonthOf.ts, src/features/usage/strips/usage.monthOf.strip.ts, src/features/usage/strips/usage.monthOf.strip.test.ts, docs/generated/catalog.md, docs/generated/catalog.json
  - `parseMonth` table test (good month, bad format, month 13, future month). Strip test: a past month returns its rows, not signed in gives the toast. Reuses `pure.usage.summarize`. Catalog refresh. Full `pnpm check`.
  - _Requirements: 9.5_

- [x] 6. Check view functions
  - Mode: sequential
  - Writes: src/features/products/ui/check-view.ts, src/features/products/ui/check-view.test.ts
  - New `Hit` fields, `badgeShape`, `statusLabel`, `categoryLabel`, `readTime`, `matchLabel`, `summaryLine`, `otherCountry`, `MISS_TEXT`, category in `pageUrl`, `parsePageParams` and `searchUrl`, `retryState`, examples with hints. Remove the certificate badge. Countries from `src/shared/countries.ts`. Table tests, with a banned-words row.
  - _Requirements: 1.2, 1.3, 1.5, 1.7, 6.6, 6.10, 7.2, 7.3_

- [x] 7. Check and Results screens
  - Mode: sequential
  - Writes: src/features/products/ui/check-view.ts, src/features/products/ui/check-view.test.ts, src/shared/ui/theme.ts, src/features/products/ui/CheckPage/CheckPage.tsx, src/features/products/ui/CheckPage/ResultCard.tsx, src/features/products/ui/CheckPage/ResultsStates.tsx, src/features/products/ui/CheckPage/CheckGuide.tsx, src/features/products/ui/CheckPage/CheckPage.stories.tsx, src/features/products/ui/CheckPage/ResultsStates.stories.tsx, src/features/products/ui/CheckPage/CheckGuide.stories.tsx, src/features/products/page.tsx
  - Check layout (tiles, labelled field, examples, guide), Results layout (top bar, sidebar or category row, summary with Copy link, cards, end note), all states including the 429 wait bar. The new card. Still served at `/` until task 8.
  - _Requirements: 6.1 to 6.9, 6.11, 7.1 to 7.4, 1.4 to 1.6_

- [x] 8. Site feature: Landing and API & services, and the route move
  - Mode: sequential
  - Writes: src/features/site/feature.json, src/features/site/feature.ts, src/features/site/index.ts, src/features/site/page.tsx, src/features/site/ui/site-view.ts, src/features/site/ui/site-view.test.ts, src/features/site/ui/Landing/Landing.tsx, src/features/site/ui/Landing/Landing.stories.tsx, src/features/site/ui/QuickCheck/QuickCheck.tsx, src/features/site/ui/QuickCheck/QuickCheck.stories.tsx, src/features/site/ui/ServicesList/ServicesList.tsx, src/features/site/ui/ServicesList/ServicesList.stories.tsx, src/features/products/feature.json, src/features/products/page.tsx, src/app/page.tsx, src/app/check/page.tsx, src/app/services/page.tsx, src/app/features.ts, src/lib/http.ts, tests/e2e/ui-copy.test.ts
  - Products manifest: `/` stub becomes `/check`; delete `src/app/page.tsx`; `pnpm feature enable products --yes` writes `src/app/check/page.tsx`; then `pnpm feature enable site --yes` writes `/` and `/services`. Landing with hero, quick check, services grid, data sources and principles, developer example, pricing preview, JSON-LD and the legacy redirect. API & services with numbered rows and registers covered. Export `ANONYMOUS_RULE`. Copy test. Full `pnpm check`.
  - _Requirements: 5.1 to 5.7, 8.1 to 8.3, 10.3, 12.3_

- [x] 9. Pricing page
  - Mode: sequential
  - Writes: src/shared/ui/theme.ts, src/features/billing/ui/billing-view.ts, src/features/billing/ui/billing-view.test.ts, src/features/billing/ui/CurrencySwitch/CurrencySwitch.tsx, src/features/billing/ui/CurrencySwitch/CurrencySwitch.stories.tsx, src/features/billing/ui/PricingTable/PricingTable.tsx, src/features/billing/ui/PricingTable/PricingTable.stories.tsx, src/features/billing/page.tsx, src/features/billing/feature.json, src/app/pricing/page.tsx
  - `billing-view` (currencies, price text with placeholders, plan rows, cancel text, plan action). Currency switch as links. Pricing table from `billing.offer`. `/pricing` stub via `pnpm feature enable billing --yes`.
  - _Requirements: 8.4 to 8.8_

- [x] 10. Billing page
  - Mode: sequential
  - Writes: src/features/billing/page.tsx, src/features/billing/ui/BillingEditor.tsx, src/features/billing/ui/BillingPanel/BillingPanel.tsx, src/features/billing/ui/BillingPanel/BillingPanel.stories.tsx, src/features/billing/ui/FakeCheckout/FakeCheckout.tsx, src/features/billing/feature.json, src/app/billing/page.tsx
  - Account menu, currency switch, current-plan panel, plan cards, Cancel Pro only on Pro, not-signed-in message. No nested `<main>`. Test checkout in theme colours.
  - _Requirements: 9.1, 9.8, 9.9, 9.11, 10.4_

- [x] 11. API keys page
  - Mode: sequential
  - Writes: src/features/api-keys/ui/keys-view.ts, src/features/api-keys/ui/keys-view.test.ts, src/features/api-keys/page.tsx, src/features/api-keys/ui/KeysEditor.tsx, src/features/api-keys/ui/KeysPortal/KeysPortal.tsx, src/features/api-keys/ui/KeysPortal/KeysPortal.stories.tsx
  - Show-once panel with Copy key and "I have saved it", expiry choices, key table with state badges, Rotate and Revoke (danger, confirm). Not-signed-in message. No nested `<main>`.
  - _Requirements: 9.1 to 9.4, 9.11, 10.4_

- [x] 12. Usage page
  - Mode: sequential
  - Writes: src/app/limits.ts, src/features/usage/ui/usage-view.ts, src/features/usage/ui/usage-view.test.ts, src/features/usage/page.tsx, src/features/usage/feature.json, src/app/usage/page.tsx, src/features/usage/ui/UsagePanel/UsagePanel.tsx, src/features/usage/ui/UsagePanel/UsagePanel.stories.tsx
  - `planLimits` from the existing `limitsFor` hook. Month picker (`?month=`), total against the limit with bar, percent, left and reset date, by-endpoint table with a total row and the not_found note. Stub rewritten via `pnpm feature enable usage --yes`. Full `pnpm check`.
  - _Requirements: 9.1, 9.5 to 9.7, 9.11, 10.4_

- [x] 13. Log in, Sign up and Log out
  - Mode: sequential
  - Writes: src/features/accounts/ui/auth-view.ts, src/features/accounts/ui/auth-view.test.ts, src/features/accounts/page.tsx, src/features/accounts/actions.ts, src/features/accounts/ui/AuthForm/AuthForm.tsx, src/features/accounts/ui/AuthForm/PasswordField.tsx, src/features/accounts/ui/AuthForm/AuthForm.stories.tsx, src/features/accounts/logout.ts, src/features/accounts/feature.json, src/app/logout/route.ts, src/app/login/page.tsx, src/app/signup/page.tsx, tests/e2e/logout.test.ts
  - Designed pages: form panel and side panel, password Show / Hide, rule hint, error block, busy state, links. Success goes to `/keys`. `POST /logout` route (stub via `pnpm feature enable accounts --yes`) with an e2e test: cookie removed, session ended, 303 to `/login`. No nested `<main>`.
  - _Requirements: 14.1 to 14.10, 10.4_

- [x] 14. Docs, not found and error pages
  - Mode: sequential
  - Writes: src/features/site/ui/docs-view.ts, src/features/site/ui/docs-view.test.ts, src/features/site/ui/DocsPage/DocsPage.tsx, src/features/site/ui/DocsPage/DocsPage.stories.tsx, src/features/site/page.tsx, src/features/site/feature.json, src/app/docs/page.tsx, src/app/not-found.tsx, src/app/error.tsx, tests/e2e/ui-copy.test.ts
  - Docs sections as data with the side index; `/docs` stub via `pnpm feature enable site --yes`; copy test covers the docs limits. Not-found page (404) and error page with Try again. Full `pnpm check`.
  - _Requirements: 15.1 to 15.4, 16.1, 16.2, 4.5_

- [x] 15. SEO
  - Mode: sequential
  - Writes: src/app/sitemap.ts, src/app/robots.ts, src/app/opengraph-image.png, src/features/products/page.tsx, src/features/products/feature.json, src/app/check/page.tsx, src/features/site/page.tsx, src/app/keys/layout.tsx, src/app/usage/layout.tsx, src/app/billing/layout.tsx
  - Sitemap (add `/docs`) and robots for the new paths. A new Open Graph card in the new look (static PNG). Check each page's title, description, canonical and single `<h1>`.
  - _Requirements: 10.1 to 10.3_

- [x] 16. Visual check of every story
  - Mode: sequential
  - Writes: .kiro/specs/ui-redesign/progress.md, src/features/site/ui/site-view.ts, src/features/site/ui/site-view.test.ts
  - `pnpm storybook`, then a Playwright script in the scratchpad screenshots every story at 360 by 800 and 1280 by 900, light and dark, and reports any sideways scroll. Read the screenshots, fix what is wrong (files in the change plan only), record the result.
  - _Requirements: 12.1, 2.4, 2.8, 10.5_

- [x] 17. Build and look locally
  - Mode: sequential
  - Writes: .kiro/specs/ui-redesign/progress.md, src/app/keys/layout.tsx, src/app/usage/layout.tsx, src/app/billing/layout.tsx, src/features/accounts/page.tsx
  - `pnpm build:vinext`, run the Worker, fetch every page and check one `<main>`, one `<h1>`, the footer wording and Kiro link, the `/?q=` redirect, no "certificate" text, and the fonts load. Screenshots of each page at 360 and 1280, light and dark. Full `pnpm check`.
  - _Requirements: 12.2, 11.5, 1.7_

- [x] 18. Docs
  - Mode: sequential
  - Writes: docs/ui-brief.md, README.md
  - Record the confirmed paths and decisions in the brief, and the screens and the `site` feature in the README.
  - _Requirements: 11.5_
