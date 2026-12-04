---
created: 2026-12-03
updated: 2026-12-03
---

# Implementation Plan: Product Check Website (F4)

All tasks run one at a time in the main tree. Every task: append a `started` row to `progress.md` (time from `date -u`), then on finish tick it, append a `done` row and commit as `task(check-page/<id>): <title>`. Memory is low on this host, so the full `pnpm check` runs at tasks 2, 4 and 6, and tasks 1 and 3 run `pnpm typecheck`, `pnpm conformance` and their own tests.

Time is short (deadline Dec 4, 2:00 PM PT, which is 22:00 UTC). If it runs out, cut in this order: the example chips, the address handling (back button), the dark colour scheme, the stories file. Never cut the deploy.

- [x] 1. The page's plain functions and their tests
  - Mode: sequential
  - Writes: src/features/products/ui/check-view.ts, src/features/products/ui/check-view.test.ts
  - `searchUrl`, `pageUrl`, `parsePageParams`, `statusInfo`, `badgesOf`, `factsOf`, `errorText`, `demoNotice`, `EXAMPLES`.
  - _Requirements: 1.4 to 1.7, 1.11, 4.3_

- [x] 2. The public search endpoint
  - Mode: sequential
  - Writes: src/features/products/endpoints.ts, src/features/products/index.ts, src/features/products/feature.json, src/app/api/v1/public/search/route.ts, tests/e2e/products-public.test.ts
  - `publicSearchEndpoint`, its route stub, and the end-to-end test.
  - _Requirements: 2.1 to 2.4_

- [x] 3. The check page and its components
  - Mode: sequential
  - Writes: src/features/products/page.tsx, src/features/products/ui/CheckPage/CheckPage.tsx, src/features/products/ui/CheckPage/ResultCard.tsx, src/features/products/ui/CheckPage/CheckPage.stories.tsx
  - Server page, client search component, result card, stories.
  - _Requirements: 1.1 to 1.3, 1.8 to 1.10, 4.1, 4.2_

- [x] 4. The shell and the home route
  - Mode: sequential
  - Writes: src/app/layout.tsx, src/features/products/feature.json, src/features/profile/feature.json, src/app/features.ts, src/app/page.tsx, README.md
  - `pnpm feature disable profile --yes`, add the `/` stub to the manifest, `pnpm feature enable products --yes`. New layout with header, footer (with "Made with Kiro"), title, viewport and styles. A "Made with Kiro" section in `README.md`.
  - _Requirements: 3.1 to 3.5_

- [x] 5. Build and look locally
  - Mode: sequential
  - Writes: .kiro/specs/check-page/progress.md
  - `pnpm build:vinext`, start the Worker, fetch `/` and the public search with `curl`, check the HTML has the form and the footer wording, and fix what is wrong.
  - _Requirements: 1.1, 2.1, 3.2_

- [x] 6. Deploy and look at the live site
  - Mode: sequential
  - Writes: src/features/products/page.tsx, docs/deploy.md, .kiro/specs/check-page/progress.md
  - `pnpm deploy:vinext` (the login is already done). Open the live site in the browser at 360 px and 1200 px, take one screenshot of each, run a search for each example, and record the result. The D1 data is already loaded and is not loaded again.
  - _Requirements: 4.4, 1.10_
