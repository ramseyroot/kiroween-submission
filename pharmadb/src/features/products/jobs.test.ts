// The three scraper jobs against a fake Greenbook built from the recorded pages (requirement 5.2), on both databases.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { ok } from "../../lib/result.ts";
import { runStrip } from "../../lib/strip.ts";
import type { RegisterReader } from "../../ports/reader.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../test-utils/ports.ts";
import type { DatabaseKind } from "../../test-utils/ports.ts";
import { nafdacRecordId } from "./domain.ts";
import { productsFeature } from "./feature.ts";
import { runNafdacScrape, STATE } from "./jobs.ts";
import { readNafdacState } from "./strips/nafdac.state.strip.ts";
import { searchProducts } from "./strips/products.search.strip.ts";

type Row = Record<string, unknown>;

/** Every distinct row of the recorded pages, by product_id. */
function recordedRows(): Row[] {
  const dir = new URL("./fixtures/greenbook/", import.meta.url);
  const rows = new Map<number, Row>();
  for (const file of readdirSync(dir)) {
    const page = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as { data: Row[] };
    for (const row of page.data) rows.set(Number(row.product_id), row);
  }
  return [...rows.values()];
}

/** Answers DataTables requests the way Greenbook does: order, start, length and a search on the number. */
function fakeGreenbook(rows: Row[]) {
  const requests: URL[] = [];
  const reader: RegisterReader = {
    name: "fake-greenbook",
    async getJson(url: string) {
      const u = new URL(url);
      requests.push(u);
      const col = u.searchParams.get(`columns[${u.searchParams.get("order[0][column]")}][data]`) ?? "product_id";
      const dir = u.searchParams.get("order[0][dir]") === "desc" ? -1 : 1;
      const search = (u.searchParams.get("search[value]") ?? "").toLowerCase();
      const start = Number(u.searchParams.get("start"));
      const length = Number(u.searchParams.get("length"));
      const found = rows
        .filter((r) => search === "" || String(r.NAFDAC).toLowerCase().includes(search))
        .sort((a, b) => {
          const x = col === "updated_at" ? String(a.updated_at) : Number(a.product_id);
          const y = col === "updated_at" ? String(b.updated_at) : Number(b.product_id);
          return x < y ? -dir : x > y ? dir : 0;
        });
      return ok({ draw: "1", recordsTotal: rows.length, recordsFiltered: found.length, data: found.slice(start, start + length) });
    },
  };
  return { reader, requests };
}

async function setup(database: DatabaseKind, rows: Row[]) {
  const env = await makeTestPorts({ database, features: [productsFeature] });
  const fake = fakeGreenbook(rows);
  env.ports.reader = fake.reader;
  return { ...env, fake };
}

const OPTS = { pageSize: 10, pauseMs: 0 } as const;

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`nafdac jobs [db ${database}]: ${name}`, () => body(database));
}

matrix("the fill stores every product in the copy and the index, then says it is done", async (database) => {
  const rows = recordedRows();
  const env = await setup(database, rows);
  try {
    const r = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(r.error, null);
    assert.equal(r.fill?.stoppedBy, "all products in");
    assert.equal(r.fill?.saved, rows.length);
    const one = rows[0]!;
    const stored = await env.ports.database.read("nafdac_products").get(nafdacRecordId(Number(one.product_id)));
    assert.equal(stored.ok && stored.value?.nafdac, one.NAFDAC);
    assert.equal(stored.ok && stored.value?.composition, one.composition ?? null);
    const applicant = (one.applicant as { id: number; name: string }) ?? null;
    if (applicant) {
      const a = await env.ports.database.read("nafdac_applicants").get(String(applicant.id));
      assert.equal(a.ok && a.value?.name, applicant.name);
    }
    const found = await runStrip(searchProducts, env.ports, { q: String(one.NAFDAC), country: "NG" });
    assert.equal(found.ok && found.value.results[0]?.regNo, one.NAFDAC);
    assert.match(found.ok ? (found.value.results[0]?.sourceUrl ?? "") : "", /greenbook\.nafdac\.gov\.ng\/products\/details\//);
  } finally {
    env.cleanup();
  }
});

matrix("the fill resumes from its saved place", async (database) => {
  const rows = recordedRows();
  const env = await setup(database, rows);
  try {
    await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"], maxPagesPerJob: 1 });
    const place = await runStrip(readNafdacState, env.ports, { job: STATE.fillStart });
    assert.equal(place.ok && place.value.value, "10");
    await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"], maxPagesPerJob: 1 });
    const again = await runStrip(readNafdacState, env.ports, { job: STATE.fillStart });
    assert.equal(again.ok && again.value.value, "20");
    assert.equal(env.fake.requests.at(-1)?.searchParams.get("start"), "10");
  } finally {
    env.cleanup();
  }
});

matrix("new items: only the new product is saved, and the job stops at a known id", async (database) => {
  const rows = recordedRows();
  const env = await setup(database, rows);
  try {
    await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    const top = Math.max(...rows.map((r) => Number(r.product_id)));
    rows.push({ ...rows[0]!, product_id: top + 1, NAFDAC: "Z9-9999", product_name: "Brand New Tablet" });
    const r = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["newItems"] });
    assert.equal(r.newItems?.saved, 1);
    assert.equal(r.newItems?.pages, 1);
    const state = await runStrip(readNafdacState, env.ports, { job: STATE.highestId });
    assert.equal(state.ok && state.value.value, String(top + 1));
  } finally {
    env.cleanup();
  }
});

matrix("recheck: a renewed product is updated, and an expired number Greenbook no longer has is marked missing", async (database) => {
  const rows = recordedRows();
  const env = await setup(database, rows);
  try {
    await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    const expired = rows.find((r) => String(r.expiry_date) < "2026-11-23")!;
    const gone = rows.filter((r) => String(r.expiry_date) < "2026-11-23" && r !== expired)[0];
    const renewed = { ...expired, expiry_date: "2031-01-01", status: "Active", updated_at: "2099-01-01T00:00:00.000000Z" };
    rows.splice(rows.indexOf(expired), 1, renewed);
    if (gone) rows.splice(rows.indexOf(gone), 1);
    const r = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["recheck"] });
    assert.equal(r.error, null);
    const after = await env.ports.database.read("nafdac_products").get(nafdacRecordId(Number(expired.product_id)));
    assert.equal(after.ok && after.value?.expiry_date, "2031-01-01");
    if (gone) {
      const missing = await env.ports.database.read("nafdac_products").get(nafdacRecordId(Number(gone.product_id)));
      assert.equal(typeof (missing.ok && missing.value?.missing_since), "string");
      assert.ok((r.recheck?.missing ?? 0) >= 1);
    }
  } finally {
    env.cleanup();
  }
});

matrix("an unknown field is reported, the known fields are saved, and a second run writes nothing for unchanged rows", async (database) => {
  const rows = recordedRows().map((r, i) => (i === 0 ? { ...r, new_column: "x" } : r));
  const env = await setup(database, rows);
  try {
    const first = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.deepEqual(first.unknownFields, ["new_column"]);
    const stored = await env.ports.database.read("nafdac_products").get(nafdacRecordId(Number(rows[0]!.product_id)));
    assert.equal(stored.ok && stored.value?.nafdac, rows[0]!.NAFDAC);
    const second = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["newItems"] });
    assert.equal(second.newItems?.saved, 0);
    assert.equal(second.newItems?.indexed, 0);
  } finally {
    env.cleanup();
  }
});

matrix("the daily write budget stops a job before a page", async (database) => {
  const env = await setup(database, recordedRows());
  try {
    const r = await runNafdacScrape(env.ports, { ...OPTS, jobs: ["fill"], dailyBudget: 100 });
    assert.equal(r.fill?.stoppedBy, "daily write budget");
    assert.equal(r.fill?.pages, 0);
  } finally {
    env.cleanup();
  }
});
