// The NAFDAC scraper run (spec nafdac-scrape, requirement 2): the three jobs, in order, over the strips.
// Like the seed, this is a plain loop that runs strips. It holds no data rules of its own: where a job stopped is in
// `scrape_state`, and every write goes through a strip.
//
// - fill: pages by product_id ascending from the saved place, until every product is in. While the fill is not done
//   the other two jobs do not run: they stop at the newest id and the newest updated_at we hold, and the fill sets those.
// - newItems: pages by product_id descending, and stops at the first page that reaches an id we hold.
// - recheck: (a) pages by updated_at descending, and stops at the first page that reaches the newest updated_at we
//   hold; (b) looks up to `recheckLimit` expired products up by number, and marks each as checked or missing.
// Each changed product goes into the search index through `products.save`.

import type { Ports } from "../../lib/step.ts";
import { runStrip } from "../../lib/strip.ts";
import type { FetchPage, ProductInput, Stored } from "./domain.ts";
import { fetchNafdacPage } from "./strips/nafdac.fetchPage.strip.ts";
import { listExpiredNafdac, markNafdacChecked } from "./strips/nafdac.recheck.strip.ts";
import { logNafdacRun, readNafdacDayWrites } from "./strips/nafdac.runs.strip.ts";
import { readNafdacState, writeNafdacState } from "./strips/nafdac.state.strip.ts";
import { storeNafdacPage } from "./strips/nafdac.store.strip.ts";
import { saveProduct } from "./strips/products.save.strip.ts";

/**
 * Writes one index entry costs: the product row and its search pieces. Measured on the first live page
 * (2026-12-03): 500 products made 21,721 search pieces, about 44 each, so 46 with the product row and margin.
 */
const INDEX_WRITES = 46;

export const STATE = {
  fillStart: "nafdac.fill.start",
  fillDone: "nafdac.fill.done",
  highestId: "nafdac.highest_id",
  newestUpdated: "nafdac.newest_updated_at",
} as const;

export type ScrapeOptions = {
  pageSize?: number;
  /** Pause between Greenbook requests (requirement 2.6). Tests pass 0. */
  pauseMs?: number;
  /** Row writes allowed per UTC day (requirement 2.4). */
  dailyBudget?: number;
  recheckLimit?: number;
  /** A cap on pages per job, for tests and a first careful run. */
  maxPagesPerJob?: number;
  /** Which jobs run. Default all three. */
  jobs?: readonly ("fill" | "newItems" | "recheck")[];
};

export type JobSummary = { pages: number; rows: number; saved: number; unchanged: number; indexed: number; writes: number; stoppedBy: string; error?: string };
export type ScrapeSummary = {
  startedAt: string;
  endedAt: string;
  writes: number;
  budgetLeft: number;
  unknownFields: string[];
  fill?: JobSummary;
  newItems?: JobSummary;
  recheck?: JobSummary & { looked: number; missing: number };
  error: string | null;
};

const job = (): JobSummary => ({ pages: 0, rows: 0, saved: 0, unchanged: 0, indexed: 0, writes: 0, stoppedBy: "" });

export async function runNafdacScrape(ports: Ports, options: ScrapeOptions = {}): Promise<ScrapeSummary> {
  const pageSize = options.pageSize ?? 500;
  const pauseMs = options.pauseMs ?? 2000;
  const maxPages = options.maxPagesPerJob ?? Number.POSITIVE_INFINITY;
  const jobs = new Set(options.jobs ?? ["fill", "newItems", "recheck"]);
  const startedAt = ports.clock.now();
  const day = startedAt.slice(0, 10);
  const unknown = new Set<string>();
  const summary: ScrapeSummary = { startedAt, endedAt: startedAt, writes: 0, budgetLeft: 0, unknownFields: [], error: null };
  const note = (message: string, data: Record<string, string | number | boolean> = {}) =>
    ports.logger.log({ stripId: "scrape", step: "jobs.nafdac", class: "job", phase: "debug", message, data });

  const used = await runStrip(readNafdacDayWrites, ports, { source: "nafdac", day });
  let budget = (options.dailyBudget ?? 80_000) - (used.ok ? used.value.writes : 0);
  let firstRequest = true;
  const pause = async () => {
    if (!firstRequest && pauseMs > 0) await new Promise((r) => setTimeout(r, pauseMs));
    firstRequest = false;
  };

  const state = async (key: string): Promise<string | null> => {
    const r = await runStrip(readNafdacState, ports, { job: key });
    if (!r.ok) throw new Error(`could not read ${key}: ${r.error.kind}`);
    return r.value.value;
  };
  const setState = async (key: string, value: string | null) => {
    const r = await runStrip(writeNafdacState, ports, { job: key, value });
    if (!r.ok) throw new Error(`could not save ${key}: ${r.error.kind}`);
  };
  const index = async (changed: readonly ProductInput[], into: JobSummary) => {
    for (const product of changed) {
      const r = await runStrip(saveProduct, ports, product);
      if (!r.ok) throw new Error(`index save failed for ${product.regNo}: ${r.error.kind}`);
      into.indexed++;
      into.writes += INDEX_WRITES;
      budget -= INDEX_WRITES;
    }
  };
  /** One page: fetch, store, index. Returns what the store saw, or throws with the reason. */
  const page = async (request: FetchPage, into: JobSummary): Promise<Stored> => {
    await pause();
    const fetched = await runStrip(fetchNafdacPage, ports, request);
    if (!fetched.ok) throw new Error(`Greenbook page failed: ${fetched.error.kind}`);
    for (const f of fetched.value.unknownFields) unknown.add(f);
    const stored = await runStrip(storeNafdacPage, ports, fetched.value);
    if (!stored.ok) throw new Error(`store failed: ${stored.error.kind}`);
    into.pages++;
    into.rows += stored.value.rows;
    into.saved += stored.value.changed.length;
    into.unchanged += stored.value.unchanged;
    into.writes += stored.value.writes;
    budget -= stored.value.writes;
    await index(stored.value.changed, into);
    return stored.value;
  };
  const enoughBudget = () => budget >= pageSize * INDEX_WRITES;
  const higher = (a: string | null, b: string | null) => (a === null ? b : b === null ? a : a > b ? a : b);

  try {
    let fillDone = (await state(STATE.fillDone)) !== null;

    if (jobs.has("fill") && !fillDone) {
      const s = (summary.fill = job());
      let start = Number((await state(STATE.fillStart)) ?? "0");
      let highest = Number((await state(STATE.highestId)) ?? "0");
      let newest = await state(STATE.newestUpdated);
      for (;;) {
        if (s.pages >= maxPages) { s.stoppedBy = "page cap"; break; }
        if (!enoughBudget()) { s.stoppedBy = "daily write budget"; break; }
        const got = await page({ order: "product_id", dir: "asc", start, length: pageSize, search: "" }, s);
        start += got.rows;
        if (got.highestId !== null) highest = Math.max(highest, got.highestId);
        newest = higher(newest, got.newestUpdatedAt);
        await setState(STATE.fillStart, String(start));
        await setState(STATE.highestId, String(highest));
        if (newest !== null) await setState(STATE.newestUpdated, newest);
        if (got.rows < pageSize || start >= got.total) {
          await setState(STATE.fillDone, ports.clock.now());
          fillDone = true;
          s.stoppedBy = "all products in";
          break;
        }
      }
      note("fill", { pages: s.pages, saved: s.saved, start, stoppedBy: s.stoppedBy });
    }

    if (jobs.has("newItems") && fillDone) {
      const s = (summary.newItems = job());
      const known = Number((await state(STATE.highestId)) ?? "0");
      let highest = known;
      for (let start = 0; ; start += pageSize) {
        if (s.pages >= maxPages) { s.stoppedBy = "page cap"; break; }
        if (!enoughBudget()) { s.stoppedBy = "daily write budget"; break; }
        const got = await page({ order: "product_id", dir: "desc", start, length: pageSize, search: "" }, s);
        if (got.highestId !== null) highest = Math.max(highest, got.highestId);
        if (got.rows < pageSize || got.lowestId === null || got.lowestId <= known) { s.stoppedBy = "reached a known id"; break; }
      }
      await setState(STATE.highestId, String(highest));
      note("newItems", { pages: s.pages, saved: s.saved });
    }

    if (jobs.has("recheck") && fillDone) {
      const s = (summary.recheck = { ...job(), looked: 0, missing: 0 });
      const known = await state(STATE.newestUpdated);
      let newest = known;
      for (let start = 0; ; start += pageSize) {
        if (s.pages >= maxPages) { s.stoppedBy = "page cap"; break; }
        if (!enoughBudget()) { s.stoppedBy = "daily write budget"; break; }
        const got = await page({ order: "updated_at", dir: "desc", start, length: pageSize, search: "" }, s);
        newest = higher(newest, got.newestUpdatedAt);
        if (got.rows < pageSize || got.oldestUpdatedAt === null || (known !== null && got.oldestUpdatedAt <= known)) { s.stoppedBy = "reached a known update"; break; }
      }
      if (newest !== null) await setState(STATE.newestUpdated, newest);

      const expired = await runStrip(listExpiredNafdac, ports, { today: day, limit: options.recheckLimit ?? 200 });
      if (!expired.ok) throw new Error(`listing expired products failed: ${expired.error.kind}`);
      for (const item of expired.value.items) {
        if (budget < INDEX_WRITES * 2) { s.stoppedBy = "daily write budget"; break; }
        const got = await page({ order: "product_id", dir: "asc", start: 0, length: 10, search: item.nafdac }, s);
        s.looked++;
        // Greenbook's search also matches longer numbers (A4-1001 finds A4-100160), so only the same record counts.
        const stillThere = got.ids.includes(item.id);
        if (!stillThere) s.missing++;
        const marked = await runStrip(markNafdacChecked, ports, { id: item.id, date: ports.clock.now(), missing: !stillThere });
        if (!marked.ok) throw new Error(`marking ${item.nafdac} failed: ${marked.error.kind}`);
        s.writes++;
        budget--;
      }
      note("recheck", { pages: s.pages, looked: s.looked, missing: s.missing });
    }
  } catch (thrown) {
    summary.error = thrown instanceof Error ? thrown.message : "scrape failed";
  }

  summary.endedAt = ports.clock.now();
  summary.writes = (summary.fill?.writes ?? 0) + (summary.newItems?.writes ?? 0) + (summary.recheck?.writes ?? 0);
  summary.budgetLeft = Math.max(0, budget);
  summary.unknownFields = [...unknown].sort();
  const logged = await runStrip(logNafdacRun, ports, {
    id: `nafdac-${summary.startedAt}-${ports.ids.next()}`,
    source: "nafdac",
    day,
    startedAt: summary.startedAt,
    endedAt: summary.endedAt,
    writes: summary.writes,
    summary: JSON.stringify({ fill: summary.fill, newItems: summary.newItems, recheck: summary.recheck, unknownFields: summary.unknownFields }),
    error: summary.error,
  });
  if (!logged.ok && summary.error === null) summary.error = `run log failed: ${logged.error.kind}`;
  return summary;
}
