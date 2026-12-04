// pnpm scrape:ghana: one run of the Ghana FDA scraper (spec ghana-scrape). It writes to the D1 database named by
// CF_ACCOUNT_ID, CF_D1_DATABASE_ID and CF_D1_TOKEN, over the D1 HTTP API, with the `scraper-ghana` profile. That
// profile skips the certificate check for verifypermit.fdaghana.gov.gh only.
//
// Options (environment): SCRAPE_JOBS (comma list of fill,newItems,recheck), SCRAPE_WRITE_BUDGET (default 40000),
// SCRAPE_MAX_PAGES (pages per job), SCRAPE_PAGE_SIZE (default 100), SCRAPE_PAUSE_MS (default 5000).
// The token is read from the environment only. Nothing here prints it.

import { composeOrThrow } from "../src/config/compose.ts";
import { productsFeature, runGhanaScrape } from "../src/features/products/index.ts";

const env = { ...process.env, APP_ENV: process.env.APP_ENV ?? "scraper-ghana", APP_NAME: "pharmadb" };
const { ports } = composeOrThrow({ env });

const migrated = await ports.database.migrate(productsFeature.collections);
if (!migrated.ok) {
  process.stderr.write(`could not prepare the tables: ${migrated.error.kind}: ${migrated.error.message}\n`);
  process.exit(1);
}

const jobs = (process.env.SCRAPE_JOBS ?? "fill,newItems,recheck")
  .split(",")
  .map((j) => j.trim())
  .filter((j): j is "fill" | "newItems" | "recheck" => j === "fill" || j === "newItems" || j === "recheck");
const num = (name: string) => (process.env[name] ? Number(process.env[name]) : undefined);
const options = {
  jobs,
  ...(num("SCRAPE_WRITE_BUDGET") === undefined ? {} : { dailyBudget: num("SCRAPE_WRITE_BUDGET")! }),
  ...(num("SCRAPE_MAX_PAGES") === undefined ? {} : { maxPagesPerJob: num("SCRAPE_MAX_PAGES")! }),
  ...(num("SCRAPE_PAGE_SIZE") === undefined ? {} : { pageSize: num("SCRAPE_PAGE_SIZE")! }),
  ...(num("SCRAPE_PAUSE_MS") === undefined ? {} : { pauseMs: num("SCRAPE_PAUSE_MS")! }),
};

const summary = await runGhanaScrape(ports, options);
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
process.exit(summary.error === null ? 0 : 1);
