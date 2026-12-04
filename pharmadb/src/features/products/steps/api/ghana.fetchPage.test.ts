// Recorded Ghana FDA answers, offline: one per status the step must handle.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createMemoryReader } from "../../../../adapters/reader/memory/index.ts";
import { makeTestPorts } from "../../../../test-utils/ports.ts";
import { fetchGhanaPage } from "./ghana.fetchPage.ts";

const page = readFileSync(new URL("../../fixtures/ghana/fill-page-1.json", import.meta.url), "utf8");
const HOST = "verifypermit.fdaghana.gov.gh";
const INPUT = { order: "registration_number", dir: "asc", start: 0, length: 20, search: "", regNo: "" } as const;

async function run(status: number, body: string, input: Record<string, unknown> = INPUT, insecureHosts: string[] = [HOST]) {
  const { ports } = await makeTestPorts();
  const reader = createMemoryReader({ hosts: [HOST], insecureHosts });
  reader.put(() => true, status, body);
  ports.reader = reader;
  const r = await fetchGhanaPage.execute(input as never, { stripId: "t", ports });
  return { r, url: new URL(reader.requests[0] ?? "https://x/"), reader };
}

const dataOf = (url: URL, key: string) => url.searchParams.get(`columns[${url.searchParams.get(key)}][data]`);

test("api.ghana.fetchPage: a recorded page comes back with its total, filtered count and rows", async () => {
  const { r, url } = await run(200, page);
  assert.equal(r.ok && r.value.total, 12695);
  assert.equal(r.ok && r.value.filtered, 12695);
  assert.equal(r.ok && r.value.rows.length, 20);
  assert.equal(url.hostname, HOST);
  assert.equal(url.pathname, "/publicsearch");
});

test("api.ghana.fetchPage: sorts by the number, then by the product name", async () => {
  const { url } = await run(200, page);
  assert.equal(dataOf(url, "order[0][column]"), "registration_number");
  assert.equal(url.searchParams.get("order[0][dir]"), "asc");
  assert.equal(dataOf(url, "order[1][column]"), "product_name");
});

test("api.ghana.fetchPage: sort by expiry date descending", async () => {
  const { url } = await run(200, page, { ...INPUT, order: "expiry_date", dir: "desc" });
  assert.equal(dataOf(url, "order[0][column]"), "expiry_date");
  assert.equal(url.searchParams.get("order[0][dir]"), "desc");
});

test("api.ghana.fetchPage: a number is a search on the registration_number column, a word is the global search", async () => {
  const { url } = await run(200, page, { ...INPUT, regNo: "FDA/DA 08-001", search: "para" });
  const col = url.searchParams.get("order[0][column]");
  assert.equal(url.searchParams.get(`columns[${col}][search][value]`), "FDA/DA 08-001");
  assert.equal(url.searchParams.get("search[value]"), "para");
});

test("api.ghana.fetchPage: the row number and button columns are not searchable", async () => {
  const { url } = await run(200, page);
  assert.equal(url.searchParams.get("columns[0][data]"), "DT_RowIndex");
  assert.equal(url.searchParams.get("columns[0][searchable]"), "false");
  assert.equal(url.searchParams.get("columns[6][data]"), "action");
  assert.equal(url.searchParams.get("columns[6][searchable]"), "false");
});

test("api.ghana.fetchPage: it asks to skip the certificate check, and the reader refuses when the host is not listed", async () => {
  const listed = await run(200, page);
  assert.equal(listed.r.ok, true);
  assert.equal(listed.reader.lastHeaders["x-requested-with"], "XMLHttpRequest");
  const unlisted = await run(200, page, INPUT, []);
  assert.equal(!unlisted.r.ok && unlisted.r.error.kind, "forbidden");
});

const statuses: [number, string, string, boolean][] = [
  [429, "slow down", "rate_limited", true],
  [500, "error", "upstream", true],
  [503, "maintenance", "upstream", true],
  [403, "blocked", "unauthorized", false],
  [404, "gone", "upstream", false],
  [200, "<html>Server Error</html>", "upstream", true],
  [200, JSON.stringify({ message: "Server Error" }), "upstream", true],
];
for (const [status, body, kind, retryable] of statuses) {
  test(`api.ghana.fetchPage: ${status} ${body.slice(0, 20)} is ${kind}`, async () => {
    const { r } = await run(status, body);
    assert.equal(!r.ok && r.error.kind, kind);
    assert.equal(!r.ok && r.error.retryable, retryable);
  });
}

test("api.ghana.fetchPage: a bad input is a validation error", async () => {
  const { ports } = await makeTestPorts();
  const r = await fetchGhanaPage.execute({ ...INPUT, order: "id" } as never, { stripId: "t", ports });
  assert.equal(r.ok, false);
});
