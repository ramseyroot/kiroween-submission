---
status: active
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: PharmaDB UI redesign (F6)

The catalog (`docs/generated/catalog.md`) was read. This spec adds two read strips and three steps. It changes no existing step or strip. Everything else is pages, UI, view functions, stubs and static files.

## Strips in this spec

- billing.offer (new)
- usage.monthOf (new)

Used unchanged: accounts.logout (through the new `/logout` route), products.search (through the public endpoint), keys.list, keys.create, keys.rotate, keys.revoke, billing.plan, billing.checkout, billing.cancel, usage.month, accounts.login, accounts.signup.

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| db.billing.listPlans | new | billing.offer | | Guests need the plans for Pricing | db.billing.currentPlan: needs a signed-in account and also reads subscriptions |
| pure.usage.parseMonth | new | usage.monthOf | | Check the month from the address | |
| db.usage.listMonthOf | new | usage.monthOf | | Read a chosen month | db.usage.listMonth: reads only the clock's month, takes no month, and serves the API quota. Adding a month input would widen it (R17) |
| pure.usage.summarize | reuse | usage.monthOf | | Input `{ month, rows }` is exactly what listMonthOf returns | |

No step is shared by both new strips, so no shared-step task is needed.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/shared/ui/theme.ts | 2 to 16 | Created in task 1. Later tasks add the shared classes their screens need, and task 16 fixes what the visual check finds |
| src/shared/ui/Toast/Toast.tsx | 1 | Theme colours (used by every developer page) |
| src/app/layout.tsx | 2 | New shell: theme, Header, Footer |
| src/features/products/ui/check-view.ts | 6 | New Hit fields, badge shapes, no certificate badge, `/check` addresses, category, read time, match label, miss text, countries from shared |
| src/features/products/ui/check-view.test.ts | 6 | Follows |
| src/features/products/ui/CheckPage/CheckPage.tsx | 7 | Check and Results layouts, states, category filter, copy link |
| src/features/products/ui/CheckPage/ResultCard.tsx | 7 | New card |
| src/features/products/ui/CheckPage/CheckPage.stories.tsx | 7 | New states |
| src/features/products/page.tsx | 7, 8 | New Check layout (7); page moves to `/check` and JSON-LD moves to Landing (8) |
| src/features/products/feature.json | 8 | The `src/app/page.tsx` stub becomes `src/app/check/page.tsx` |
| src/app/page.tsx | 8 | Stub rewritten by `pnpm feature enable site` (products gives up `/`) |
| src/app/features.ts | 8 | `pnpm feature enable site` adds the site line |
| src/lib/http.ts | 8 | Export `ANONYMOUS_RULE` (value and use unchanged), so the copy test can compare it |
| src/features/billing/page.tsx | 9, 10 | Add `PricingPage` (9); new Billing layout, no nested `<main>` (10) |
| src/features/billing/feature.json | 9 | Add the `/pricing` stub |
| src/features/billing/ui/BillingEditor.tsx | 10 | Passes currency and the new props |
| src/features/billing/ui/BillingPanel/BillingPanel.tsx | 10 | New layout and states |
| src/features/billing/ui/BillingPanel/BillingPanel.stories.tsx | 10 | New states |
| src/features/billing/ui/FakeCheckout/FakeCheckout.tsx | 10 | Theme colours only (the test checkout must stay readable in dark mode) |
| src/features/api-keys/page.tsx | 11 | Account menu; no nested `<main>` |
| src/features/api-keys/ui/KeysEditor.tsx | 11 | Passes the new props |
| src/features/api-keys/ui/KeysPortal/KeysPortal.tsx | 11 | Show-once panel, expiry choices, key table |
| src/features/api-keys/ui/KeysPortal/KeysPortal.stories.tsx | 11 | New states |
| src/features/usage/page.tsx | 12 | Month from the address, limits prop, account menu; no nested `<main>` |
| src/features/usage/feature.json | 12 | The `/usage` stub passes limits and the month |
| src/app/usage/page.tsx | 12 | Stub rewritten by `pnpm feature enable usage` |
| src/features/usage/ui/UsagePanel/UsagePanel.tsx | 12 | Month picker, bar, table with a total row |
| src/features/usage/ui/UsagePanel/UsagePanel.stories.tsx | 12 | New states |
| src/features/accounts/page.tsx | 13 | Designed Log in and Sign up pages; no nested `<main>` |
| src/features/accounts/actions.ts | 13 | After log in or sign up, redirect to `/keys` instead of `/` |
| src/features/accounts/feature.json | 13 | Add the `POST /logout` route stub |
| src/features/accounts/ui/AuthForm/AuthForm.tsx | 13 | New layout, password Show / Hide, error block, side panel |
| src/features/accounts/ui/AuthForm/AuthForm.stories.tsx | 13 | New states |
| src/features/site/page.tsx | 14 | Add `DocsPage` (file is new in task 8) |
| src/features/site/feature.json | 14 | Add the `/docs` stub (file is new in task 8) |
| tests/e2e/ui-copy.test.ts | 14 | Cover the docs limits (file is new in task 8) |
| src/app/sitemap.ts | 15 | New paths |
| src/app/robots.ts | 15 | Keep blocks, allow `/check`, `/services`, `/pricing` |
| src/app/opengraph-image.png | 15 | New card in the new look |
| docs/ui-brief.md | 18 | Paths and decisions confirmed by this spec |
| README.md | 18 | Screens and the new feature |

Task 16 (visual check) may find fixes. A fix to a file in this table, or to any file this spec creates, is allowed in task 16. A fix to any other existing file is a plan edit, reviewed first.

`src/app/**` and `docs/**` are not guarded folders. They are listed so the whole change is visible.

New files (no plan entry needed, listed for review):
- `public/fonts/*` (six woff2 files and `OFL.txt`)
- `.storybook/preview.tsx`
- `src/shared/countries.ts`; `src/shared/ui/theme.ts`; `src/shared/ui/shell-view.ts` and test
- `src/shared/ui/{Logo,Header,Footer,AccountMenu,CountryPicker,StatusBadge}/*` with stories, and `src/shared/ui/Header/ActiveLink.tsx`
- `src/features/site/**` (the new feature)
- `src/features/products/ui/CheckPage/{ResultsStates,CheckGuide}.tsx` and their stories
- `src/features/billing/steps/db/billing.listPlans.ts`, `strips/billing.offer.strip.ts` and test, `ui/billing-view.ts` and test, `ui/{CurrencySwitch,PricingTable}/*`
- `src/features/usage/steps/pure/usage.parseMonth.ts` and test, `steps/db/usage.listMonthOf.ts`, `strips/usage.monthOf.strip.ts` and test, `ui/usage-view.ts` and test
- `src/features/api-keys/ui/keys-view.ts` and test
- `src/features/accounts/ui/auth-view.ts` and test, `ui/AuthForm/PasswordField.tsx`, `logout.ts`, and the stub `src/app/logout/route.ts`, `tests/e2e/logout.test.ts`
- `src/features/site/ui/docs-view.ts` and test, `ui/DocsPage/*`, the stub `src/app/docs/page.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`
- `src/app/limits.ts`, `src/app/icon.svg`, `src/app/apple-icon.png`, and the stubs `src/app/check/page.tsx`, `src/app/services/page.tsx`, `src/app/pricing/page.tsx`
- `tests/e2e/ui-copy.test.ts`
- `docs/generated/*` (catalog refresh)

Not touched: the `products.search` strip and every other step and strip; the scrapers; the API endpoints; the database.

## Affected strip tests

None. No existing step or strip changes. New strips bring their own tests: `billing.offer.strip.test.ts`, `usage.monthOf.strip.test.ts`.

**Plan edit 1 (2026-12-04, approved by the user):** `src/shared/ui/theme.ts` is listed for tasks 2 to 16 (R37 found the task 2 edit), and task 16 may fix any file this spec creates.
