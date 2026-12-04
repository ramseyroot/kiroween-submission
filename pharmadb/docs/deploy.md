---
created: 2026-12-03
updated: 2026-12-04
---

# Deploy PharmaDB to Cloudflare Workers

PharmaDB runs as a Worker with a D1 database, on the `workers` profile. Specs: `.kiro/specs/cloudflare-deploy/`, `.kiro/specs/check-page/`, `.kiro/specs/pharmadb-brand/`.

## Live

- Address: https://nafdac-fda-api.kampuscrave.workers.dev. The domain `pharmadb.africa` is not bought yet. When it is, set `SITE_URL` to it.
- Worker `nafdac-fda-api`. D1 database `nafdac-fda-db`, id `0304343b-1e37-4691-bfc5-074119a9e748`.
- The database holds the common-name list (aliases). Register entries arrive with the scrape (release R2). Until then every search answers "no entries".
- The Worker adds no products and no accounts at startup. `APP_SEED` is not set.
- 2026-12-03: version `d2afc34d-40fa-4b78-a2a9-8d201e4e39af` (PharmaDB, design C). The demo account, its API key, its usage rows and the two profile test users were deleted from D1. One account, `test-vendor@example.com`, was kept, because it was not made by the agent. Checked: `/`, `/ng`, `/gh`, `/robots.txt`, `/sitemap.xml` and `/opengraph-image.png` answer 200, the page has no "demo" text, and the public search returns an empty list.

## Steps

Run these in `/home/ramsey-root/dev_env/nafdac-fda-api`. Step 1 needs you, because it uses your Cloudflare account.

1. **Log in** (opens a browser): `npx cf auth login`. Check with `npx cf auth whoami`.
2. **Deploy**: `pnpm deploy:vinext`. It builds and uploads the Worker. The `DB` binding is declared in `cloudflare.config.ts` as `bindings.d1({ name: "nafdac-fda-db" })`. If the deploy does not create the database, create it with `npx cf d1 create --name nafdac-fda-db`, then deploy again.
3. **Check**: `curl -i "<url>/api/v1/products/NG/A4-1001"` gives 401 without a key.

## NAFDAC scraper (spec nafdac-scrape)

- Runs in GitHub Actions in the private repository https://github.com/ramseyroot/pharmadb, workflow `scrape`, every hour at minute 17 and by hand, 100 rows a page, 5 s pause, 1 page per job, 40,000 writes a day (changed 2026-12-04) (Actions, scrape, Run workflow). Scheduled runs use the default branch, `app/brief`.
- Secrets in the repository: `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_D1_TOKEN` (a Cloudflare token with D1 edit only).
- By hand on your machine: put the same three values in `.cloudflare/scraper.env` (git ignores it), then `set -a; . .cloudflare/scraper.env; set +a; pnpm scrape`. `SCRAPE_JOBS=fill` and `SCRAPE_MAX_PAGES=1` limit a run.
- First live run, 2026-12-03 22:40 UTC: 1 page, 500 products saved and indexed, 0 unknown fields, about 8 minutes. The search found real products, including `amoxicilin` (a typo).
- Speed on the free plan: each product costs about 46 row writes (copy row, index row, about 44 search pieces). The daily budget of 80,000 writes is about 1,700 products, so the first full copy of about 9,150 products takes about 6 days. The Workers Paid plan would take it in one run.
- What each run did is in the `scrape_runs` table, and in the run log on GitHub.

## Limits and cautions

- **Payments are fake** on the `workers` profile. Billing pages work with the fake provider only. Production needs its own Worker, its own D1 database and a real provider.
- **Search cost.** One search makes about 3 to 12 D1 queries, depending on the number of words. This is fine on the free plan.
- **D1 batch limits** are not tested locally (workerd simulates D1). The adapter keeps each call small for that reason.
- **Free plan row writes** are about 100,000 a day. The NAFDAC register has about 9,000 products with about 25 search pieces each, so loading it takes more than one day unless the Paid plan is used or the load is spread out. This decides the design of release R2.

## Ghana FDA scraper (spec ghana-scrape)

- Runs in GitHub Actions in the private repository https://github.com/ramseyroot/pharmadb, workflow `scrape-ghana`, every hour at minute 47 and by hand (Actions, scrape-ghana, Run workflow). It uses the same three secrets as NAFDAC: `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_D1_TOKEN`.
- Each run reads 100 rows a page with a 5 second pause, one page per job. The two scrapers share the concurrency group `scrape`, so they never write at the same time. Each gets 40,000 writes a day of the free plan's 100,000. The app keeps the rest.
- By hand on this computer: put the three variables in the environment (for example from `.cloudflare/scraper.env`), then `pnpm scrape:ghana`. Options: `SCRAPE_JOBS`, `SCRAPE_MAX_PAGES`, `SCRAPE_PAGE_SIZE`, `SCRAPE_PAUSE_MS`, `SCRAPE_WRITE_BUDGET`.
- The certificate check is skipped for verifypermit.fdaghana.gov.gh only, because its certificate has expired. Every Ghana record carries `tls_verified` false. The API returns the flag; the UI does not show a certificate label (see `docs/ui-brief.md`, rule 7).
- The fill finishes when the copy holds as many products as the register lists. If it cannot find some, it says how many are short in the run log (`scrape_runs.summary`).
