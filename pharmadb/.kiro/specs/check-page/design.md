---
created: 2026-12-03
updated: 2026-12-03
---

# Design: Product Check Website (F4)

Implements `requirements.md`.

## 1. Facts from the code

- Pages are server components in a feature's `page.tsx`, with a one-line route stub in `src/app/` written from the feature's `feature.json`. The profile feature owns `src/app/page.tsx` today. A path has one owner, so the profile feature is switched off first (`pnpm feature disable profile --yes`, which deletes its stub), then `products` takes `/`.
- Endpoints are `{ name, auth, input, strip }`. `auth: "none"` makes the pipeline use an anonymous principal limited to 20 requests a minute per IP (`ANONYMOUS_RULE` in `src/lib/http.ts`), and anonymous requests are not recorded in usage.
- UI components are client components in `ui/<Name>/` with a story file. Styles are inline. There is no CSS framework and no React test library, so UI logic goes in plain functions that `node --test` can run.
- `src/app/layout.tsx` is plain (system font, 24 px margin). It is the one shared shell.
- The Worker runs the page and the API together, so the page calls its own origin: `fetch("/api/v1/public/search?...")`.

## 2. Layout

```
src/features/products/
  endpoints.ts                 + publicSearchEndpoint (auth "none")
  index.ts                     + exports it
  feature.json                 + routes: "/" and "/api/v1/public/search"
  page.tsx                     the home page (server component): intro, <CheckPage/>, API section
  ui/check-view.ts             plain functions: searchUrl, parseSearchUrl, statusLabel, badges, errorText
  ui/check-view.test.ts
  ui/CheckPage/CheckPage.tsx   client component: country choice, box, fetch, states
  ui/CheckPage/ResultCard.tsx  one result
  ui/CheckPage/CheckPage.stories.tsx
src/app/layout.tsx             header, footer, title, viewport, global styles (edited)
tests/e2e/products-public.test.ts
```

## 3. Public search endpoint

`publicSearchEndpoint = { name: "products.publicSearch", auth: "none", input: same as searchEndpoint, strip: searchProducts }`. The route stub is `src/app/api/v1/public/search/route.ts`. Nothing else changes. The same strip means the same tests and the same wording rules.

Cost: the anonymous limit is 20 a minute per IP address. A visitor behind a shared address could hit it. Acceptable for a demo, and the page shows the 429 message with the retry time.

## 4. The page

- `page.tsx` (server component) renders the intro text, `<CheckPage initial={...}/>` where `initial` comes from `searchParams` (`country`, `q`), and the "Use the API" section (a `curl` example, the four endpoints in a short table, a link to `/keys`).
- `CheckPage` (client): state `{ country, q, status: "idle"|"loading"|"done"|"error", results, message }`. On submit it updates the address with `history.replaceState` (and `pushState` on a new search, so back works), calls the public endpoint, and renders. It keeps the last result while loading. Pressing Enter submits. Example chips set the box and submit.
- `ResultCard`: name (heading), brand under it, a row of labelled facts, badges row (category, status, "Demo data", certificate note), a link "Open the source register" (`sourceUrl`, opens in a new tab with `rel="noopener noreferrer"`).
- No product data, no ranking, no safety wording lives in the UI. Labels (`active` to "Active") and error texts live in `check-view.ts`.

## 5. check-view.ts (tested)

| Function | Does |
|---|---|
| `searchUrl({ country, q })` | `/api/v1/public/search?country=..&q=..` with encoding |
| `pageUrl({ country, q })` | `/?country=..&q=..`, `/` when the box is empty |
| `parsePageParams(params)` | country `NG` or `GH` (default `NG`), `q` text, limited to 100 characters |
| `statusInfo(status)` | `{ label, tone }`: Active, Expired, Withdrawn, Status unknown, with tone `good`, `warn`, `bad`, `muted` |
| `badgesOf(hit)` | list of `{ text, tone }`: category, status, "Demo data", "Certificate not verified" |
| `factsOf(hit)` | labelled facts, only those present: Registration number, Company, Form, Strength, Approved, Expires |
| `errorText(status, body)` | text for 400 (the API's message), 429 (with retry seconds from `retry-after`), 5xx, and network failure |
| `demoNotice(results)` | the notice text when any result has `source: "demo"`, otherwise null (requirement 1.11) |
| `EXAMPLES` | the four example searches |

## 6. Shell (`layout.tsx`)

A header with the site name and three links (Check `/`, API keys `/keys`, Usage `/usage`), a main area with a centred column of at most 760 px, a footer with the wording of requirement 3.2 and, on its own line, "Made with Kiro" as a link to https://kiro.dev (new tab, `rel="noopener noreferrer"`, accent colour, 44 px tall tap area), `<meta viewport>` through Next's `viewport` export, and a small global style block (font, colours as CSS variables, focus ring, `prefers-color-scheme` dark variant, 44 px tap targets). Colours: text `#1d2433` on `#ffffff`, accent green `#0b6b3a` (contrast 6.4 to 1 on white), warning `#8a5a00`, danger `#a4262c`, muted `#5a6475`. Other pages (login, keys, usage, billing) keep their own markup inside the new shell.

## 7. Tests and checks

- `check-view.test.ts`: every function above, including URLs with spaces and slashes, a missing country, 429 with and without `retry-after`, no output ever contains the words "safe" or "fake".
- `tests/e2e/products-public.test.ts`: the public endpoint through `handleApi` on both databases: no key needed, 400 without a country, the 21st request in a minute is 429, the key-protected endpoint still returns 401 without a key, and a public search is not counted in an account's usage.
- Task 5 fetches `/` and checks the HTML holds the form, the footer wording and the "Made with Kiro" link to `https://kiro.dev`, and holds no "demo data" wording in the footer.
- Build and look: `pnpm build:vinext`, deploy, then a browser check of the live site at 360 px and 1200 px width.

## 8. Risks

1. A client component in vinext on Workers: the spike built the example client components, so the path works.
2. The `/` route: `pnpm feature enable` must write a stub for a path freed by `disable profile`. If it refuses, the stub is written by hand and the check tells.
3. Anonymous limit of 20 a minute per IP: demo visitors on one office network may see 429. The message tells them to wait.

## Open

1. Anything in `requirements.md` marked proposed.
