// The Ghana FDA scraper run (spec ghana-scrape, requirement 2): the three jobs, in order, over the strips.
// Like `jobs.ts` for NAFDAC, this is a plain loop that runs strips. It holds no data rules of its own: where a job
// stopped is in `scrape_state`, and every write goes through a strip.
//
// - fill: pages the register sorted by registration number, then product name, saving its place. At the end of a pass
//   it counts the products it holds. It is done only when that equals the register's total. A short pass is repeated
//   backwards, and then by searching each first letter of the name (design section 5).
// - newItems: the register has no usable newest-first sort. It reads the first page sorted by expiry date, and when
//   the register's total differs from the total at the end of the fill, it starts the fill again.
// - recheck: looks up to `recheckLimit` expired products up by number, and marks each as checked or missing.
// Each changed product goes into the search index through `products.save`.

import type { Ports } from "../../lib/step.ts";
import { runStrip } from "../../lib/strip.ts";
import type { ProductInput } from "./domain.ts";
import type { GhanaFetchPage, GhanaStored } from "./ghana-domain.ts";
import { fetchGhanaRows } from "./strips/ghana.fetchPage.strip.ts";
import { countGhanaCopy, listExpiredGhana, markGhanaChecked } from "./strips/ghana.recheck.strip.ts";
import { logGhanaScrapeRun, readGhanaWritesToday } from "./strips/ghana.runs.strip.ts";
import { readGhanaScrapeState, writeGhanaScrapeState } from "./strips/ghana.state.strip.ts";
import { storeGhanaRows } from "./strips/ghana.store.strip.ts";
import { saveProduct } from "./strips/products.save.strip.ts";

/** Writes one index entry costs: the product row and its search pieces. Measured for NAFDAC: 46. Ghana is assumed the same. */
const INDEX_WRITES = 46;

/** The first letters the last repair searches, in order. Product names start with a letter or a digit. */
export const LETTERS = "abcdefghijklmnopqrstuvwxyz0123456789".split("");

export const GHANA_STATE = {
  place: "ghana.fill.place",
  direction: "ghana.fill.direction",
  letter: "ghana.fill.letter",
  done: "ghana.fill.done",
  knownTotal: "ghana.known_total",
} as const;

export type GhanaScrapeOptions = {
  pageSize?: number;
  /** Pause between register requests (requirement 2.6). Tests pass 0. */
  pauseMs?: number;
  /** Row writes allowed per UTC day for this register (requirement 2.4). */
  dailyBudget?: number;
  recheckLimit?: number;
  /** A cap on pages per job. */
  maxPagesPerJob?: number;
  jobs?: readonly ("fill" | "newItems" | "recheck")[];
};

export type GhanaJobSummary = { pages: number; rows: number; saved: number; unchanged: number; indexed: number; writes: number; stoppedBy: string; error?: string };
export type GhanaScrapeSummary = {
  startedAt: string;
  endedAt: string;
  writes: number;
  budgetLeft: number;
  unknownFields: string[];
  idMismatch: number;
  /** How many products the register lists that the copy does not hold, when the fill gave up. */
  short: number;
  fill?: GhanaJobSummary;
  newItems?: GhanaJobSummary;
  recheck?: GhanaJobSummary & { looked: number; missing: number };
  error: string | null;
};

const job = (): GhanaJobSummary => ({ pages: 0, rows: 0, saved: 0, unchanged: 0, indexed: 0, writes: 0, stoppedBy: "" });

export async function runGhanaScrape(ports: Ports, options: GhanaScrapeOptions = {}): Promise<GhanaScrapeSummary> {
  const pageSize = options.pageSize ?? 100;
  const pauseMs = options.pauseMs ?? 5000;
  const maxPages = options.maxPagesPerJob ?? Number.POSITIVE_INFINITY;
  const jobs = new Set(options.jobs ?? ["fill", "newItems", "recheck"]);
  const startedAt = ports.clock.now();
  const day = startedAt.slice(0, 10);
  const unknown = new Set<string>();
  let idMismatch = 0;
  const summary: GhanaScrapeSummary = { startedAt, endedAt: startedAt, writes: 0, budgetLeft: 0, unknownFields: [], idMismatch: 0, short: 0, error: null };
  const note = (message: string, data: Record<string, string | number | boolean> = {}) =>
    ports.logger.log({ stripId: "scrape", step: "jobs.ghana", class: "job", phase: "debug", message, data });

  const used = await runStrip(readGhanaWritesToday, ports, { source: "ghana-fda", day });
  let budget = (options.dailyBudget ?? 40_000) - (used.ok ? used.value.writes : 0);
  let firstRequest = true;
  const pause = async () => {
    if (!firstRequest && pauseMs > 0) await new Promise((r) => setTimeout(r, pauseMs));
    firstRequest = false;
  };

  const state = async (key: string): Promise<string | null> => {
    const r = await runStrip(readGhanaScrapeState, ports, { job: key });
    if (!r.ok) throw new Error(`could not read ${key}: ${r.error.kind}`);
    return r.value.value;
  };
  const setState = async (key: string, value: string | null) => {
    const r = await runStrip(writeGhanaScrapeState, ports, { job: key, value });
    if (!r.ok) throw new Error(`could not save ${key}: ${r.error.kind}`);
  };
  const index = async (changed: readonly ProductInput[], into: GhanaJobSummary) => {
    for (const product of changed) {
      const r = await runStrip(saveProduct, ports, product);
      if (!r.ok) throw new Error(`index save failed for ${product.regNo}: ${r.error.kind}`);
      into.indexed++;
      into.writes += INDEX_WRITES;
      budget -= INDEX_WRITES;
    }
  };
  /** One page: fetch, store, index. Returns what the store saw, or throws with the reason. */
  const page = async (request: Partial<GhanaFetchPage> & Pick<GhanaFetchPage, "order" | "dir" | "start" | "length">, into: GhanaJobSummary): Promise<GhanaStored> => {
    await pause();
    const fetched = await runStrip(fetchGhanaRows, ports, { search: "", regNo: "", ...request });
    if (!fetched.ok) throw new Error(`Ghana FDA page failed: ${fetched.error.kind}`);
    for (const f of fetched.value.unknownFields) unknown.add(f);
    idMismatch += fetched.value.idMismatch.length;
    const stored = await runStrip(storeGhanaRows, ports, fetched.value);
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
  const count = async (): Promise<number> => {
    const r = await runStrip(countGhanaCopy, ports, {});
    if (!r.ok) throw new Error(`counting the copy failed: ${r.error.kind}`);
    return r.value.distinct;
  };

  try {
    let fillDone = (await state(GHANA_STATE.done)) !== null;

    if (jobs.has("fill") && !fillDone) {
      const s = (summary.fill = job());
      let start = Number((await state(GHANA_STATE.place)) ?? "0");
      let direction = (await state(GHANA_STATE.direction)) ?? "asc";
      let letter = Number((await state(GHANA_STATE.letter)) ?? "0");
      for (;;) {
        if (s.pages >= maxPages) { s.stoppedBy = "page cap"; break; }
        if (!enoughBudget()) { s.stoppedBy = "daily write budget"; break; }
        const letters = direction === "letters";
        const got = await page(
          letters
            ? { order: "registration_number", dir: "asc", start, length: pageSize, search: LETTERS[letter] ?? "a" }
            : { order: "registration_number", dir: direction === "desc" ? "desc" : "asc", start, length: pageSize },
          s,
        );
        start += got.rows;
        const limit = letters ? got.filtered : got.total;
        const passEnded = got.rows < pageSize || start >= limit;
        if (!passEnded) {
          await setState(GHANA_STATE.place, String(start));
          continue;
        }
        // The end of a pass over the register, or of one letter of the letter search.
        if (letters && letter + 1 < LETTERS.length) {
          letter++;
          start = 0;
          await setState(GHANA_STATE.letter, String(letter));
          await setState(GHANA_STATE.place, "0");
          continue;
        }
        const held = await count();
        if (held >= got.total) {
          await setState(GHANA_STATE.knownTotal, String(got.total));
          await setState(GHANA_STATE.done, ports.clock.now());
          fillDone = true;
          s.stoppedBy = "all products in";
          break;
        }
        if (direction === "asc") direction = "desc";
        else if (direction === "desc") direction = "letters";
        else {
          summary.short = got.total - held;
          await setState(GHANA_STATE.knownTotal, String(got.total));
          await setState(GHANA_STATE.done, ports.clock.now());
          fillDone = true;
          s.stoppedBy = `all passes done, ${summary.short} products short`;
          break;
        }
        start = 0;
        letter = 0;
        await setState(GHANA_STATE.direction, direction);
        await setState(GHANA_STATE.letter, "0");
        await setState(GHANA_STATE.place, "0");
      }
      note("fill", { pages: s.pages, saved: s.saved, start, direction, stoppedBy: s.stoppedBy });
    }

    if (jobs.has("newItems") && fillDone) {
      const s = (summary.newItems = job());
      if (!enoughBudget()) s.stoppedBy = "daily write budget";
      else {
        const got = await page({ order: "expiry_date", dir: "desc", start: 0, length: pageSize }, s);
        const known = Number((await state(GHANA_STATE.knownTotal)) ?? "0");
        if (got.total !== known) {
          await setState(GHANA_STATE.done, null);
          await setState(GHANA_STATE.place, "0");
          await setState(GHANA_STATE.direction, "asc");
          await setState(GHANA_STATE.letter, "0");
          s.stoppedBy = `the register total changed from ${known} to ${got.total}: the fill starts again`;
        } else {
          s.stoppedBy = "the total is the same";
        }
      }
      note("newItems", { pages: s.pages, saved: s.saved, stoppedBy: s.stoppedBy });
    }

    if (jobs.has("recheck") && fillDone) {
      const s = (summary.recheck = { ...job(), looked: 0, missing: 0 });
      const expired = await runStrip(listExpiredGhana, ports, { today: day, limit: options.recheckLimit ?? 200 });
      if (!expired.ok) throw new Error(`listing expired products failed: ${expired.error.kind}`);
      for (const item of expired.value.items) {
        if (s.pages >= maxPages) { s.stoppedBy = "page cap"; break; }
        if (budget < INDEX_WRITES * 2) { s.stoppedBy = "daily write budget"; break; }
        const got = await page({ order: "registration_number", dir: "asc", start: 0, length: 10, regNo: item.regNo }, s);
        s.looked++;
        // A number search can match more than one product, so only the same record counts.
        const stillThere = got.ids.includes(item.id);
        if (!stillThere) s.missing++;
        const marked = await runStrip(markGhanaChecked, ports, { id: item.id, date: ports.clock.now(), missing: !stillThere });
        if (!marked.ok) throw new Error(`marking ${item.regNo} failed: ${marked.error.kind}`);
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
  summary.idMismatch = idMismatch;
  const logged = await runStrip(logGhanaScrapeRun, ports, {
    id: `ghana-fda-${summary.startedAt}-${ports.ids.next()}`,
    source: "ghana-fda",
    day,
    startedAt: summary.startedAt,
    endedAt: summary.endedAt,
    writes: summary.writes,
    summary: JSON.stringify({ fill: summary.fill, newItems: summary.newItems, recheck: summary.recheck, unknownFields: summary.unknownFields, idMismatch, short: summary.short }),
    error: summary.error,
  });
  if (!logged.ok && summary.error === null) summary.error = `run log failed: ${logged.error.kind}`;
  return summary;
}
