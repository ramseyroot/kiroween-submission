---
status: done
created: 2026-12-04
updated: 2026-12-04
---

# Change Plan: Frontend, built from the design handoff

I read the catalog (`docs/generated/catalog.md`). The billing steps `db.billing.currentPlan` and `db.billing.findPlan` read plans, but neither fits: `currentPlan` needs a signed-in principal and also reads `subscriptions`, and `findPlan` reads one plan by id for a checkout. A visitor's plan list needs a step with no principal that reads `plans` only, so it is `new`. No other step or strip is added or changed.

## Strips in this spec

- billing.offer (new)

The other screens show the existing strips `search.run`, `search.ai`, `companies.list`, `companies.get`, `companies.mine`, `companies.save`, `keys.list`, `keys.create`, `keys.revoke`, `keys.rotate`, `billing.plan`, `billing.checkout`, `billing.cancel`, `usage.month`, `accounts.login`, `accounts.signup` and `accounts.logout`. None of them is edited.

## Steps

| Step | Action | Used by (this spec) | Affected strips | Reason | Distinct from |
|---|---|---|---|---|---|
| db.billing.listPlans | new | billing.offer | | Lists every plan on offer for a visitor, with no principal, reading `plans` only | db.billing.currentPlan (needs a signed-in principal, also reads subscriptions), db.billing.findPlan (one plan by id, for a checkout) |

No planned name is a near-duplicate of an existing step ("list" is not in `nearDuplicateVerbs`). R39 will confirm.

## Existing files to edit

Existing files in the guarded folders:

| File | Task | Reason |
|---|---|---|
| src/shared/ui/Toast/Toast.tsx | 2 | Design look: CSS Module, the reference code in monospace |
| src/shared/ui/Toast/Toast.stories.tsx | 2 | Stories for the new look |
| src/features/billing/domain.ts | 4 | `SEED_PLANS` in GHS (pesewas), Pro at 9,900 (GHS 99) |
| src/features/billing/strips/billing.strips.test.ts | 4 | Test money in GHS, Pro's price 9,900 |
| src/adapters/payments/contract.test.ts | 4 | Test money in GHS. The invalid-currency cases become "ghs" and "CEDI" |
| src/adapters/payments/fake/fake.test.ts | 4 | Test money in GHS |
| src/adapters/payments/none/none.test.ts | 4 | Test money in GHS |
| src/adapters/payments/paystack/paystack.test.ts | 4 | Test money and recorded responses in GHS |
| src/adapters/payments/paystack/fixtures/verify.success.json | 4 | Recorded response in GHS (added 2026-12-04: missed in the first list, same instruction) |
| src/adapters/payments/paystack/fixtures/webhook.charge.success.json | 4 | Recorded response in GHS (added 2026-12-04) |
| src/adapters/payments/paystack/fixtures/webhook.invoice.payment_failed.json | 4 | Recorded response in GHS (added 2026-12-04) |
| src/features/billing/feature.json | 5 | Adds the `/pricing` route stub |
| src/features/billing/page.tsx | 5 | New `PricingPage`. `BillingPage` gets the account tabs and the new layout |
| src/features/billing/index.ts | 5 | Exports the new strip `offer`, as it does every other billing strip |
| src/features/billing/ui/BillingPanel/BillingPanel.tsx | 5 | Restyle, uses `PlanCard` |
| src/features/billing/ui/BillingPanel/BillingPanel.stories.tsx | 5 | Stories for the restyle, Active and Cancelled |
| src/features/profile/feature.json | 6 | Route stub moves from `/` to `/profile` (G1) |
| src/features/search/feature.json | 6 | Adds the `/` route stub (home) |
| src/features/search/page.tsx | 6 | Restyle `SearchPage`, new `HomePage` |
| src/features/search/ui/AiBox/AiBox.tsx | 6 | Restyle |
| src/features/search/ui/AiBox/AiBox.stories.tsx | 6 | Stories for the restyle |
| src/features/search/ui/FilterForm/FilterForm.tsx | 6 | Restyle, `rail` and `home` variants, folding summary |
| src/features/search/ui/FilterForm/FilterForm.stories.tsx | 6 | Stories for both variants |
| src/features/search/ui/SearchResults/SearchResults.tsx | 6 | Restyle, shared `CompanyCard`, empty state, paging line |
| src/features/search/ui/SearchResults/SearchResults.stories.tsx | 6 | Stories for the restyle |
| src/features/search/ui/ResultCard/ResultCard.tsx | 6 | Deleted, replaced by the shared `CompanyCard` |
| src/features/search/ui/styles.ts | 6 | Deleted, replaced by CSS Modules |
| src/features/companies/page.tsx | 7 | Restyle of the three pages, account tabs on `/company` |
| src/features/companies/ui/CompanyCard/CompanyCard.tsx | 7 | Deleted, replaced by the shared `CompanyCard` |
| src/features/companies/ui/CompanyCard/CompanyCard.stories.tsx | 7 | Deleted with it |
| src/features/companies/ui/CompanyList/CompanyList.tsx | 7 | Restyle |
| src/features/companies/ui/CompanyList/CompanyList.stories.tsx | 7 | Stories for the restyle |
| src/features/companies/ui/CompanyDetail/CompanyDetail.tsx | 7 | Restyle as `company.dc.html` |
| src/features/companies/ui/CompanyDetail/CompanyDetail.stories.tsx | 7 | Stories for Verified, Pending, No account and errors |
| src/features/companies/ui/CompanyForm/CompanyForm.tsx | 7 | Restyle, sections, regions as checkboxes, phones as a textarea |
| src/features/companies/ui/CompanyForm/CompanyForm.stories.tsx | 7 | Stories for the restyle |
| src/features/companies/ui/OwnCompany/OwnCompany.tsx | 7 | Restyle of the tag, the note and the result notices |
| src/features/companies/ui/OwnCompany/OwnCompany.stories.tsx | 7 | Stories for the restyle |
| src/features/companies/ui/styles.ts | 7 | Deleted, replaced by CSS Modules |
| src/features/api-keys/page.tsx | 8 | Account tabs and page layout |
| src/features/api-keys/ui/KeysPortal/KeysPortal.tsx | 8 | Restyle, new-key panel with Copy |
| src/features/api-keys/ui/KeysPortal/KeysPortal.stories.tsx | 8 | Stories for the restyle |
| src/features/usage/page.tsx | 9 | Account tabs and page layout |
| src/features/usage/ui/UsagePanel/UsagePanel.tsx | 9 | Restyle from the parts |
| src/features/usage/ui/UsagePanel/UsagePanel.stories.tsx | 9 | Stories for the restyle |
| src/features/accounts/page.tsx | 10 | Page layout for the card |
| src/features/accounts/ui/AuthForm/AuthForm.tsx | 10 | Restyle as one narrow card |
| src/features/accounts/ui/AuthForm/AuthForm.stories.tsx | 10 | Stories for the restyle |
| src/lib/**, src/ports/**, src/shared/session.ts, src/shared/ui/view-state.ts, every step and strip file not listed | none | Not edited |

The `*Editor.tsx` files (the client wrappers with `useActionState`) are not edited. If a task finds it must edit one, it stops and asks for a plan change.

Existing files outside the guarded folders:

| File | Task | Reason |
|---|---|---|
| tests/e2e/platform.test.ts | 4 | The Pro upgrade pays GHS 99 (9,900), the new seed price (added 2026-12-04) |
| package.json, pnpm-lock.yaml | 1 | Adds `@fontsource/barlow` and `@fontsource/barlow-condensed` |
| src/app/layout.tsx | 3 | Fonts, theme, header, footer, title |
| src/app/page.tsx | 6 | Stub content now points at the search feature's `HomePage` |
| src/app/features.ts | 11 | `pnpm feature enable site --yes` adds the line |
| docs/ui-contract.md | 12 | Home, services, pricing, developers and the shell |
| docs/generated/catalog.md, docs/generated/catalog.json | 5, 12 | Regenerated after the new strip |

## New files

- `docs/design/**`: the handoff (task 1)
- `src/types/css.d.ts`, `src/shared/ui/theme.css`, `.storybook/preview.ts` (task 1)
- `src/shared/ui/format.ts`, `format.test.ts`, and `Logo`, `Icon`, `Badge`, `Button`, `Field`, `Notice`, `EmptyState`, `PageTitle`, `CompanyCard`, `ServiceCards`, `AccountTabs`, each with a CSS Module and a story (task 2)
- `src/shared/ui/SiteHeader/` (`SiteHeader.tsx`, `NavLinks.tsx`, CSS Module, story), `src/shared/ui/SiteFooter/` (same), `src/app/icon.svg` (task 3)
- `src/features/billing/steps/db/billing.listPlans.ts` and test, `strips/billing.offer.strip.ts` and test, `ui/PlanCard/` and `ui/PricingPlans/` (component, CSS Module, story), `src/app/pricing/page.tsx` (task 5)
- `src/features/search/ui/Home/` (component, CSS Module, story), CSS Modules for the search components, `src/app/profile/page.tsx` (task 6)
- CSS Modules for the companies, api-keys, usage and accounts components (tasks 7 to 10)
- `src/features/site/` (`feature.json`, `feature.ts`, `index.ts`, `page.tsx`), `src/app/services/page.tsx`, `src/app/developers/page.tsx` (task 11)

## Affected strip tests

No existing step or strip changes its contract, and no library code changes. Task 4 changes test values only: the billing strip tests and the payments adapter tests must pass after it.

## Execution mode

All tasks are sequential in the main tree, as in the earlier specs (CP1). Most tasks edit existing files, and tasks 2 and 3 are needed by all the others.

## Decisions

| ID | Topic | Decision | Status | Reason |
|---|---|---|---|---|
| CP1 | Execution | All tasks sequential in the main tree, no worktrees | confirmed (user, 2026-12-04) | Most tasks edit existing files. The shared parts come first |
| CP2 | Commits | One commit per task, `task(frontend/<id>): <title>` | confirmed (user, 2026-12-04) | As in the earlier specs |
| CP3 | Runtime | Run checks on Node 24 (`/opt/node24/bin`). The container's default is Node 22, where 6 tests are cancelled | confirmed (user, 2026-12-04) | `package.json` needs Node 24 or later |
| CP4 | Seeded databases | A `dev` database seeded before task 4 keeps NGN plans until its plan rows are removed by hand. Nothing in this spec deletes data | confirmed (user, 2026-12-04) | The seed only creates missing plans |
