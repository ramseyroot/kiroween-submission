// The three Ghana scraper jobs against a fake Ghana FDA register built from the recorded page (requirement 6.2), on
// both databases.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ok } from "../../lib/result.ts";
import { runStrip } from "../../lib/strip.ts";
import type { ReadOptions, RegisterReader } from "../../ports/reader.ts";
import { DATABASE_KINDS, makeTestPorts } from "../../test-utils/ports.ts";
import type { DatabaseKind } from "../../test-utils/ports.ts";
import { productsFeature } from "./feature.ts";
import { GHANA_STATE, runGhanaScrape } from "./ghana-jobs.ts";
import { searchProducts } from "./strips/products.search.strip.ts";

type Row = Record<string, unknown>;

const recorded = (JSON.parse(readFileSync(new URL("./fixtures/ghana/fill-page-1.json", import.meta.url), "utf8")) as { data: Row[] }).data;

type FakeOptions = {
  /** Rows the register lists in `recordsTotal` but never returns. */
  hidden?: Set<string>;
  /** Every second request comes back in the reverse order, as an unstable register would. */
  flip?: boolean;
};

/** Answers DataTables requests the way the register does: order by a column then by name, a word search, a number search. */
function fakeGhana(rows: Row[], options: FakeOptions = {}) {
  const requests: URL[] = [];
  const insecure: (boolean | undefined)[] = [];
  let count = 0;
  const reader: RegisterReader = {
    name: "fake-ghana",
    async getJson(url: string, read?: ReadOptions) {
      const u = new URL(url);
      requests.push(u);
      insecure.push(read?.allowInsecureTls);
      count++;
      const colName = (key: string) => u.searchParams.get(`columns[${u.searchParams.get(key)}][data]`) ?? "registration_number";
      const first = colName("order[0][column]");
      const dir = u.searchParams.get("order[0][dir]") === "desc" ? -1 : 1;
      const word = (u.searchParams.get("search[value]") ?? "").toLowerCase();
      const regNo = (u.searchParams.get("columns[7][search][value]") ?? "").toLowerCase();
      const start = Number(u.searchParams.get("start"));
      const length = Number(u.searchParams.get("length"));
      const visible = rows.filter((r) => !(options.hidden?.has(String(r.product_uuid)) ?? false));
      const found = visible
        .filter((r) => word === "" || String(r.product_name).toLowerCase().startsWith(word))
        .filter((r) => regNo === "" || String(r.registration_number).toLowerCase().includes(regNo))
        .sort((a, b) => {
          const x = String(a[first] ?? "");
          const y = String(b[first] ?? "");
          if (x !== y) return x < y ? -dir : dir;
          return String(a.product_name) < String(b.product_name) ? -1 : String(a.product_name) > String(b.product_name) ? 1 : 0;
        });
      if (options.flip && count % 2 === 0) found.reverse();
      return ok({ draw: 1, recordsTotal: rows.length, recordsFiltered: found.length, data: found.slice(start, start + length) });
    },
  };
  return { reader, requests, insecure };
}

async function setup(database: DatabaseKind, rows: Row[], options: FakeOptions = {}) {
  const env = await makeTestPorts({ database, features: [productsFeature] });
  const fake = fakeGhana(rows, options);
  env.ports.reader = fake.reader;
  return { ...env, fake };
}

const OPTS = { pageSize: 7, pauseMs: 0 } as const;
const state = async (ports: Awaited<ReturnType<typeof setup>>["ports"], key: string) => {
  const r = await ports.database.read("scrape_state").get(key);
  return r.ok && r.value !== null ? String(r.value.value) : null;
};

function matrix(name: string, body: (database: DatabaseKind) => Promise<void>) {
  for (const database of DATABASE_KINDS) test(`ghana jobs [db ${database}]: ${name}`, () => body(database));
}

matrix("the fill stores every product in the copy and the index, with the certificate check skipped, then says it is done", async (database) => {
  const env = await setup(database, recorded);
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(r.error, null);
    assert.equal(r.fill?.stoppedBy, "all products in");
    assert.equal(r.fill?.saved, recorded.length);
    assert.ok(env.fake.insecure.length > 0 && env.fake.insecure.every((x) => x === true));
    const one = recorded[0]!;
    const stored = await env.ports.database.read("ghana_products").get(String(one.product_uuid));
    assert.equal(stored.ok && stored.value?.registration_number, one.registration_number);
    assert.equal(stored.ok && stored.value?.tls_verified, false);
    const client = await env.ports.database.read("ghana_clients").get(String(one.client_id));
    assert.equal(client.ok && client.value?.client_name, one.client_name);
    const found = await runStrip(searchProducts, env.ports, { q: String(recorded[1]!.registration_number), country: "GH" });
    const hit = found.ok ? found.value.results[0] : undefined;
    assert.equal(hit?.country, "GH");
    assert.equal(hit?.source, "ghana-fda");
    assert.equal(hit?.tlsVerified, false);
    assert.match(hit?.sourceUrl ?? "", /verifypermit\.fdaghana\.gov\.gh\/publicsearch/);
    assert.notEqual(await state(env.ports, GHANA_STATE.done), null);
    assert.equal(await state(env.ports, GHANA_STATE.knownTotal), String(recorded.length));
  } finally {
    env.cleanup();
  }
});

matrix("nothing from Ghana lands in a NAFDAC table, and a search for NG finds nothing of Ghana's", async (database) => {
  const env = await setup(database, recorded);
  try {
    await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    const n = await env.ports.database.read("nafdac_products").list({ limit: 5 });
    assert.equal(n.ok && n.value.items.length, 0);
    const found = await runStrip(searchProducts, env.ports, { q: String(recorded[1]!.registration_number), country: "NG" });
    assert.equal(found.ok && found.value.results.length, 0);
  } finally {
    env.cleanup();
  }
});

matrix("the fill resumes from its saved place", async (database) => {
  const env = await setup(database, recorded);
  try {
    const first = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"], maxPagesPerJob: 1 });
    assert.equal(first.fill?.stoppedBy, "page cap");
    assert.equal(first.fill?.saved, 7);
    assert.equal(await state(env.ports, GHANA_STATE.place), "7");
    const second = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(second.fill?.stoppedBy, "all products in");
    assert.equal(second.fill?.saved, recorded.length - 7);
    const all = await env.ports.database.read("ghana_products").list({ limit: 200 });
    assert.equal(all.ok && all.value.items.length, recorded.length);
  } finally {
    env.cleanup();
  }
});

matrix("an unstable order adds no duplicates, and the fill is done only when the count equals the total", async (database) => {
  const env = await setup(database, recorded, { flip: true });
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(r.error, null);
    const all = await env.ports.database.read("ghana_products").list({ limit: 200 });
    const held = all.ok ? all.value.items.length : -1;
    assert.ok(held <= recorded.length);
    assert.equal(new Set(all.ok ? all.value.items.map((i) => i.id) : []).size, held);
    assert.equal(r.short, recorded.length - held);
    if (r.short === 0) assert.equal(r.fill?.stoppedBy, "all products in");
    else assert.match(r.fill?.stoppedBy ?? "", /short/);
  } finally {
    env.cleanup();
  }
});

matrix("a product the pages never return is found by the letter search", async (database) => {
  // The register lists 20 products. The sorted pages return them all, so hide one from the page walk only by making it
  // missing from both walks: the fake returns it for a word search, so the letters repair finds it.
  const rows = recorded;
  const target = rows[3]!;
  const env = await makeTestPorts({ database, features: [productsFeature] });
  const inner = fakeGhana(rows);
  env.ports.reader = {
    name: "fake-ghana-gap",
    async getJson(url: string, read?: ReadOptions) {
      const u = new URL(url);
      const word = u.searchParams.get("search[value]") ?? "";
      const res = await inner.reader.getJson(url, read);
      if (!res.ok || word !== "") return res;
      const body = res.value as { data: Row[] };
      return ok({ ...body, data: body.data.filter((r) => r.product_uuid !== target.product_uuid) });
    },
  };
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(r.error, null);
    assert.equal(r.short, 0);
    assert.equal(r.fill?.stoppedBy, "all products in");
    const stored = await env.ports.database.read("ghana_products").get(String(target.product_uuid));
    assert.equal(stored.ok && stored.value?.registration_number, target.registration_number);
  } finally {
    env.cleanup();
  }
});

matrix("when a product can never be found the fill gives up and says how many are short", async (database) => {
  const hidden = new Set([String(recorded[2]!.product_uuid)]);
  const env = await setup(database, recorded, { hidden });
  try {
    // The fake lists all 20 products in `recordsTotal` but never returns one of them.
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(r.error, null);
    assert.equal(r.short, 1);
    assert.match(r.fill?.stoppedBy ?? "", /1 products short/);
    assert.notEqual(await state(env.ports, GHANA_STATE.done), null);
  } finally {
    env.cleanup();
  }
});

matrix("an unchanged product writes nothing, in the copy or the index", async (database) => {
  const env = await setup(database, recorded);
  try {
    await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    for (const key of [GHANA_STATE.done, GHANA_STATE.place]) await env.ports.database.write("scrape_state").delete(key);
    const again = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(again.fill?.saved, 0);
    assert.equal(again.fill?.unchanged, recorded.length);
    assert.equal(again.fill?.indexed, 0);
    assert.equal(again.fill?.writes, 0);
  } finally {
    env.cleanup();
  }
});

matrix("a field the register adds is reported, and the known fields are saved", async (database) => {
  const rows = [{ ...recorded[0]!, brand_new_field: "x" }, ...recorded.slice(1)];
  const env = await setup(database, rows);
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.deepEqual(r.unknownFields, ["brand_new_field"]);
    assert.equal(r.fill?.saved, rows.length);
  } finally {
    env.cleanup();
  }
});

matrix("the write budget stops the fill", async (database) => {
  const env = await setup(database, recorded);
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"], dailyBudget: 100 });
    assert.equal(r.fill?.stoppedBy, "daily write budget");
    assert.equal(r.fill?.pages, 0);
  } finally {
    env.cleanup();
  }
});

matrix("newItems does nothing while the fill is not done, and starts the fill again when the total changes", async (database) => {
  const env = await setup(database, recorded);
  try {
    const early = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["newItems"] });
    assert.equal(early.newItems, undefined);
    await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    const same = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["newItems"] });
    assert.equal(same.newItems?.stoppedBy, "the total is the same");
    assert.notEqual(await state(env.ports, GHANA_STATE.done), null);

    const added = { ...recorded[0]!, product_uuid: "new-uuid-1", registration_number: "FDA/NEW 99-001", product_name: "ZZ NEW PRODUCT" };
    env.ports.reader = fakeGhana([...recorded, added]).reader;
    const changed = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["newItems"] });
    assert.match(changed.newItems?.stoppedBy ?? "", /changed from 20 to 21/);
    assert.equal(await state(env.ports, GHANA_STATE.done), null);
    const refill = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    assert.equal(refill.fill?.stoppedBy, "all products in");
    const stored = await env.ports.database.read("ghana_products").get("new-uuid-1");
    assert.equal(stored.ok && stored.value?.registration_number, "FDA/NEW 99-001");
  } finally {
    env.cleanup();
  }
});

matrix("the recheck finds a changed expired product and marks a missing one", async (database) => {
  const past = (r: Row, n: string): Row => ({ ...r, expiry_date: "2020-01-01", registration_number: n });
  const a = past(recorded[0]!, "FDA/AA 20-001");
  const b = past(recorded[1]!, "FDA/BB 20-002");
  const rows = [a, b, ...recorded.slice(2)];
  const env = await setup(database, rows);
  try {
    await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    // The register renews product a, and drops product b.
    const renewed = { ...a, expiry_date: "2031-01-01", status: "Valid" };
    env.ports.reader = fakeGhana([renewed, ...recorded.slice(2)]).reader;
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["recheck"] });
    assert.equal(r.error, null);
    assert.equal(r.recheck?.looked, 2);
    assert.equal(r.recheck?.missing, 1);
    const sa = await env.ports.database.read("ghana_products").get(String(a.product_uuid));
    assert.equal(sa.ok && sa.value?.missing_since, null);
    assert.ok(sa.ok && typeof sa.value?.checked_at === "string");
    const sb = await env.ports.database.read("ghana_products").get(String(b.product_uuid));
    assert.ok(sb.ok && typeof sb.value?.missing_since === "string");
    assert.equal(sb.ok && sb.value?.registration_number, "FDA/BB 20-002", "a missing product is never deleted");
  } finally {
    env.cleanup();
  }
});

matrix("a run writes one scrape_runs record with source ghana-fda, and counts only its own source in the budget", async (database) => {
  const env = await setup(database, recorded);
  try {
    const r = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"] });
    const runs = await env.ports.database.read("scrape_runs").findBy("source", "ghana-fda");
    assert.equal(runs.ok && runs.value.length, 1);
    assert.equal(runs.ok && runs.value[0]?.writes, r.writes);
    // Another source's writes do not use this register's budget.
    await env.ports.database.write("scrape_runs").create({ id: "other", source: "nafdac", day: r.startedAt.slice(0, 10), startedAt: "x", endedAt: "x", writes: 39_000, summary: "{}", error: null });
    const next = await runGhanaScrape(env.ports, { ...OPTS, jobs: ["fill"], dailyBudget: 40_000 });
    assert.ok(next.budgetLeft > 30_000);
  } finally {
    env.cleanup();
  }
});
