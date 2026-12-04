---
status: active
created: 2026-12-03
updated: 2026-12-03
---

# Change Plan: PharmaDB brand, no demo data, SEO (F5)

The catalog (`docs/generated/catalog.md`) was read. No step and no strip is added, changed or widened. All work is in pages, UI, data files, settings and metadata routes.

## Strips and steps

None new. None modified.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/products/seed-data.ts | 1 | The renamed file (see next row) |
| src/features/products/demo-data.ts | 1 | Renamed to `seed-data.ts` (`SEED_PRODUCTS`, `SEED_ALIASES`). Products use the real source values `nafdac` and `ghana-fda`. Local profile and tests only |
| src/features/products/feature.ts | 1 | Imports renamed; message text without "demo". The deployed Worker never seeds (profile `workers`, no `APP_SEED`) |
| src/features/products/domain.ts | 1 | Remove the `demo` source value |
| src/features/products/domain.test.ts | 1 | Follows the domain change |
| src/features/products/strips/products.save.strip.test.ts | 1 | Renamed fixtures |
| src/features/products/strips/products.lookup.strip.test.ts | 1 | Renamed fixtures |
| src/features/products/strips/products.search.strip.test.ts | 1 | Renamed fixtures |
| src/features/products/steps/pure/products.rank.test.ts | 1 | Renamed fixtures |
| src/features/products/steps/pure/products.parseProduct.test.ts | 1 | Renamed fixtures |
| tests/e2e/products.test.ts | 1 | Source value and test title |
| src/features/products/ui/check-view.ts | 1, 2 | Remove demo notice and badge; empty-state text; example list |
| src/features/products/ui/check-view.test.ts | 1, 2 | Follows |
| src/features/products/ui/CheckPage/CheckPage.tsx | 2 | Design C tiles and empty state |
| src/features/products/ui/CheckPage/CheckPage.stories.tsx | 2 | Follows |
| src/features/products/ui/CheckPage/ResultCard.tsx | 2 | Cards use the shared colour variables so the dark scheme is readable (the old inline colours were fixed light colours) |
| src/features/products/page.tsx | 2, 3 | Country preselect, JSON-LD |
| src/app/layout.tsx | 2, 3 | Name, footer logo, metadata, `metadataBase` |
| src/features/products/feature.json | 3 | Two more route stubs: `/ng` and `/gh` (the products feature owns them) |
| README.md | 1, 2 | Name PharmaDB, no demo wording |
| docs/deploy.md | 1 | Remove the demo-data steps |
| docs/plan/*.md | 4 | Name and demo wording, where they describe the live site |

New files: `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/ng/page.tsx` and `src/app/gh/page.tsx` (route stubs written by `pnpm feature enable`), `src/app/opengraph-image.png`, `src/features/products/ui/KiroLogo.tsx`.

Deleted: `scripts/demo-dump.ts`.

The exact list is confirmed against `git grep -i demo` at the start of task 1. Anything extra is added here before it is edited.

**Plan edit 1 (2026-12-03):** the product seed data stays as local and test data, because the end-to-end tests and the local profile need it. It is renamed and no longer says "demo" anywhere. The local account `demo@example.com` also stays, for the local profile and tests only. The live database loses its copy of it in task 4. The accounts files are therefore not edited.

## Affected strip tests

`products.save`, `products.lookup`, `products.search` (fixtures renamed only).
