---
created: 2026-12-03
updated: 2026-12-03
---

# Design: PharmaDB brand, no demo data, SEO (F5)

Implements `requirements.md`. Before building the UI, the skill `frontend-design-workflow` is followed: design C was chosen from three mockups.

## 1. Demo data

- `demo-data.ts` becomes `seed-data.ts`. It is local and test data. Its products use the sources `nafdac` and `ghana-fda`. The value `demo` is removed from `SOURCES`.
- The deployed Worker (`workers` profile) never seeds.
- `scripts/demo-dump.ts` is deleted. `docs/deploy.md` loses the demo-data steps.
- Task 4 deletes the demo account and its API key from the live database.

## 2. UI (design C)

- Tiles: Nigeria in green, Ghana in gold/red/green accents, each a button that sets `?country=`. The search box sits under the tiles. Result cards stay as built.
- Wordmark: text "PharmaDB" with a small capsule glyph in SVG. No image file.
- Kiro logo: an inline SVG in the footer, from the kiro.dev icon.
- Empty state per requirement 2.5.

## 3. SEO

- `SITE_URL` is a new setting, read in `src/app/layout.tsx` for `metadataBase`.
- Next.js metadata files: `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/opengraph-image.tsx` (static card drawn from text).
- Routes `/ng` and `/gh` are small pages with their own `generateMetadata`; they render the same check page with the country preselected.
- JSON-LD is one `<script type="application/ld+json">` on the home page.
- `noindex` on `/login`, `/signup`, `/keys`, `/usage`, `/billing` through route metadata.

## 4. Risks

- The Free plan limits a Worker to 10 ms CPU per request on some calls. Image generation for Open Graph may exceed it, so the card is a static SVG/PNG file instead of a runtime image if the first deploy fails.
- Empty database: search returns an empty list, which the page already handles.
