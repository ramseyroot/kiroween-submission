---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Frontend, built from the design handoff

All tasks are sequential in the main tree. For every task: append a `started` row to `progress.md` first. When it finishes, tick it here, append a `done` row, and commit as `task(frontend/<id>): <title>`. Before each commit, run the conformance check, the typecheck and the tests of the folders the task touched, on Node 24. Tasks 2 to 11 also check their stories build (`pnpm build-storybook`).

- [x] 1. Handoff, tokens, fonts and Storybook setup
  - Mode: sequential
  - Writes: docs/design/HANDOFF.md, docs/design/screens/company.dc.html, docs/design/screens/design-reference.dc.html, docs/design/screens/home.dc.html, docs/design/screens/keys.dc.html, docs/design/screens/pricing-billing.dc.html, docs/design/screens/search.dc.html, docs/design/screens/your-company.dc.html, docs/design/logo/cargolinq-mark.svg, docs/design/logo/cargolinq-mark-small.svg, docs/design/logo/cargolinq-mark-mono.svg, docs/design/logo/favicon.svg, package.json, pnpm-lock.yaml, src/types/css.d.ts, src/shared/ui/theme.css, .storybook/preview.ts
  - Copy the handoff, add the two font packages, write the tokens and base rules, declare CSS imports for TypeScript, load fonts and theme in Storybook.
  - _Requirements: 1.1, 1.2, 2.1 to 2.5_

- [x] 2. Shared parts
  - Mode: sequential
  - Writes: src/shared/ui/format.ts, src/shared/ui/format.test.ts, src/shared/ui/Toast/Toast.tsx, src/shared/ui/Toast/Toast.module.css, src/shared/ui/Toast/Toast.stories.tsx, src/shared/ui/Logo/Logo.tsx, src/shared/ui/Logo/Logo.module.css, src/shared/ui/Logo/Logo.stories.tsx, src/shared/ui/Icon/Icon.tsx, src/shared/ui/Icon/Icon.stories.tsx, src/shared/ui/Badge/Badge.tsx, src/shared/ui/Badge/Badge.module.css, src/shared/ui/Badge/Badge.stories.tsx, src/shared/ui/Button/Button.tsx, src/shared/ui/Button/Button.module.css, src/shared/ui/Button/Button.stories.tsx, src/shared/ui/Field/Field.tsx, src/shared/ui/Field/Field.module.css, src/shared/ui/Field/Field.stories.tsx, src/shared/ui/Notice/Notice.tsx, src/shared/ui/Notice/Notice.module.css, src/shared/ui/Notice/Notice.stories.tsx, src/shared/ui/EmptyState/EmptyState.tsx, src/shared/ui/EmptyState/EmptyState.module.css, src/shared/ui/EmptyState/EmptyState.stories.tsx, src/shared/ui/PageTitle/PageTitle.tsx, src/shared/ui/PageTitle/PageTitle.module.css, src/shared/ui/PageTitle/PageTitle.stories.tsx, src/shared/ui/CompanyCard/CompanyCard.tsx, src/shared/ui/CompanyCard/CompanyCard.module.css, src/shared/ui/CompanyCard/CompanyCard.stories.tsx, src/shared/ui/ServiceCards/ServiceCards.tsx, src/shared/ui/ServiceCards/ServiceCards.module.css, src/shared/ui/ServiceCards/ServiceCards.stories.tsx, src/shared/ui/AccountTabs/AccountTabs.tsx, src/shared/ui/AccountTabs/AccountTabs.module.css, src/shared/ui/AccountTabs/AccountTabs.stories.tsx
  - The format helpers with table-driven tests, every shared part with its story, and the restyled Toast.
  - _Requirements: 4.1 to 4.8_

- [x] 3. The shell
  - Mode: sequential
  - Writes: src/shared/ui/SiteHeader/SiteHeader.tsx, src/shared/ui/SiteHeader/NavLinks.tsx, src/shared/ui/SiteHeader/SiteHeader.module.css, src/shared/ui/SiteHeader/SiteHeader.stories.tsx, src/shared/ui/SiteFooter/SiteFooter.tsx, src/shared/ui/SiteFooter/SiteFooter.module.css, src/shared/ui/SiteFooter/SiteFooter.stories.tsx, src/app/layout.tsx, src/app/icon.svg
  - Header with the account menu and sign out, footer, favicon, title, and the layout that puts them on every page.
  - _Requirements: 3.1 to 3.9_

- [x] 4. Ghana cedis
  - Mode: sequential
  - Writes: src/features/billing/domain.ts, src/features/billing/strips/billing.strips.test.ts, src/adapters/payments/contract.test.ts, src/adapters/payments/fake/fake.test.ts, src/adapters/payments/none/none.test.ts, src/adapters/payments/paystack/paystack.test.ts, src/adapters/payments/paystack/fixtures/verify.success.json, src/adapters/payments/paystack/fixtures/webhook.charge.success.json, src/adapters/payments/paystack/fixtures/webhook.invoice.payment_failed.json, tests/e2e/platform.test.ts
  - Seed plans in GHS, Pro at 9,900 pesewas (GHS 99), every NGN test value in GHS. Run the billing and payments tests.
  - _Requirements: 8.6_

- [x] 5. Pricing and billing
  - Mode: sequential
  - Writes: src/features/billing/steps/db/billing.listPlans.ts, src/features/billing/steps/db/billing.listPlans.test.ts, src/features/billing/strips/billing.offer.strip.ts, src/features/billing/strips/billing.offer.strip.test.ts, src/features/billing/index.ts, src/features/billing/feature.json, src/features/billing/page.tsx, src/features/billing/ui/PlanCard/PlanCard.tsx, src/features/billing/ui/PlanCard/PlanCard.module.css, src/features/billing/ui/PlanCard/PlanCard.stories.tsx, src/features/billing/ui/PricingPlans/PricingPlans.tsx, src/features/billing/ui/PricingPlans/PricingPlans.module.css, src/features/billing/ui/PricingPlans/PricingPlans.stories.tsx, src/features/billing/ui/BillingPanel/BillingPanel.tsx, src/features/billing/ui/BillingPanel/BillingPanel.module.css, src/features/billing/ui/BillingPanel/BillingPanel.stories.tsx, src/app/pricing/page.tsx, docs/generated/catalog.md, docs/generated/catalog.json
  - The new step and strip with tests, the pricing page, the restyled billing page, the catalog.
  - _Requirements: 5.1 to 5.3, 5.8, 8.2, 8.3_

- [x] 6. Search and home
  - Mode: sequential
  - Writes: src/features/profile/feature.json, src/app/profile/page.tsx, src/app/page.tsx, src/features/search/feature.json, src/features/search/page.tsx, src/features/search/ui/AiBox/AiBox.tsx, src/features/search/ui/AiBox/AiBox.module.css, src/features/search/ui/AiBox/AiBox.stories.tsx, src/features/search/ui/FilterForm/FilterForm.tsx, src/features/search/ui/FilterForm/FilterForm.module.css, src/features/search/ui/FilterForm/FilterForm.stories.tsx, src/features/search/ui/SearchResults/SearchResults.tsx, src/features/search/ui/SearchResults/SearchResults.module.css, src/features/search/ui/SearchResults/SearchResults.stories.tsx, src/features/search/ui/Home/Home.tsx, src/features/search/ui/Home/Home.module.css, src/features/search/ui/Home/Home.stories.tsx, src/features/search/ui/ResultCard/ResultCard.tsx, src/features/search/ui/styles.ts
  - Move the profile demo to `/profile`, home on `/`, the restyled search page and AI box. Delete `ResultCard.tsx` and `styles.ts`.
  - _Requirements: 5.1 to 5.4, 5.8, 7.1 to 7.4_

- [x] 7. Companies
  - Mode: sequential
  - Writes: src/features/companies/page.tsx, src/features/companies/ui/CompanyCard/CompanyCard.tsx, src/features/companies/ui/CompanyCard/CompanyCard.stories.tsx, src/features/companies/ui/CompanyList/CompanyList.tsx, src/features/companies/ui/CompanyList/CompanyList.module.css, src/features/companies/ui/CompanyList/CompanyList.stories.tsx, src/features/companies/ui/CompanyDetail/CompanyDetail.tsx, src/features/companies/ui/CompanyDetail/CompanyDetail.module.css, src/features/companies/ui/CompanyDetail/CompanyDetail.stories.tsx, src/features/companies/ui/CompanyForm/CompanyForm.tsx, src/features/companies/ui/CompanyForm/CompanyForm.module.css, src/features/companies/ui/CompanyForm/CompanyForm.stories.tsx, src/features/companies/ui/OwnCompany/OwnCompany.tsx, src/features/companies/ui/OwnCompany/OwnCompany.module.css, src/features/companies/ui/OwnCompany/OwnCompany.stories.tsx, src/features/companies/ui/styles.ts
  - Company list, company page, your company. Delete the feature's `CompanyCard` and `styles.ts`.
  - _Requirements: 5.1 to 5.3, 5.5, 5.8_

- [x] 8. API keys
  - Mode: sequential
  - Writes: src/features/api-keys/page.tsx, src/features/api-keys/ui/KeysPortal/KeysPortal.tsx, src/features/api-keys/ui/KeysPortal/KeysPortal.module.css, src/features/api-keys/ui/KeysPortal/KeysPortal.stories.tsx
  - _Requirements: 5.1 to 5.3, 5.6, 5.8_

- [x] 9. Usage
  - Mode: sequential
  - Writes: src/features/usage/page.tsx, src/features/usage/ui/UsagePanel/UsagePanel.tsx, src/features/usage/ui/UsagePanel/UsagePanel.module.css, src/features/usage/ui/UsagePanel/UsagePanel.stories.tsx
  - _Requirements: 5.1 to 5.3, 5.7, 5.8_

- [x] 10. Sign in and sign up
  - Mode: sequential
  - Writes: src/features/accounts/page.tsx, src/features/accounts/ui/AuthForm/AuthForm.tsx, src/features/accounts/ui/AuthForm/AuthForm.module.css, src/features/accounts/ui/AuthForm/AuthForm.stories.tsx
  - _Requirements: 6.1 to 6.4_

- [x] 11. Services and developers
  - Mode: sequential
  - Writes: src/features/site/feature.json, src/features/site/feature.ts, src/features/site/index.ts, src/features/site/page.tsx, src/features/site/site.module.css, src/app/features.ts, src/app/services/page.tsx, src/app/developers/page.tsx
  - The `site` feature, enabled with `pnpm feature enable site --yes`.
  - _Requirements: 8.1, 8.4, 8.5_

- [x] 12. Contract, full check and screenshots
  - Mode: sequential
  - Writes: docs/ui-contract.md, docs/generated/catalog.md, docs/generated/catalog.json
  - Update the contract, then run `pnpm check`, `pnpm build-storybook`, `pnpm build` and the Playwright pass (D10). Fix what they find, in the task that owns the file, through a plan change if the file is not listed.
  - _Requirements: 9.1 to 9.4_
