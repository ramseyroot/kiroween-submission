---
status: done
created: 2026-12-03
updated: 2026-12-03
---

# Change Plan: Product Check Website (F4)

The catalog (`docs/generated/catalog.md`) was read. This spec adds an endpoint, a page and UI. It adds no steps and no strips, and it changes none: the public endpoint uses the existing strip `products.search`.

## Strips in this spec

None new. Used: `products.search` (unchanged).

## Steps

None.

## Existing files to edit

| File | Task | Reason |
|---|---|---|
| src/features/products/endpoints.ts | 2 | Add `publicSearchEndpoint` (new export, nothing existing changes) |
| src/features/products/index.ts | 2 | Export it |
| src/features/products/feature.json | 2, 4 | Add the route stubs for the public endpoint (task 2) and the home page (task 4) |
| src/app/features.ts | 4 | `pnpm feature disable profile --yes` removes the profile entry |
| src/features/profile/feature.json | 4 | The profile manifest names `src/app/page.tsx` as its stub, which products now owns. It moves to `src/app/profile/page.tsx`, so the profile page is at `/profile` if the feature is switched on again |
| src/app/page.tsx | 4 | The profile stub is deleted by `feature disable profile`, and written again by `feature enable products` with the products page |
| src/features/products/page.tsx | 6 | Found on the live site at 390 px width: the API table runs past the screen edge (requirement 1.10). It becomes a stacked list |
| src/app/layout.tsx | 4 | The shared header, footer (with "Made with Kiro"), title and styles |
| README.md | 4 | A "Made with Kiro" section |

New files: `src/features/products/page.tsx`, `src/features/products/ui/**`, `src/app/api/v1/public/search/route.ts`, `tests/e2e/products-public.test.ts`.

## Affected strip tests

None. No step or strip changes. The profile feature keeps its tests while switched off.
