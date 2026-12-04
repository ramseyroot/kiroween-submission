// Recorded Greenbook answers, offline: one per status the step must handle.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createMemoryReader } from "../../../../adapters/reader/memory/index.ts";
import { makeTestPorts } from "../../../../test-utils/ports.ts";
import { fetchGreenbookPage } from "./nafdac.fetchPage.ts";

const page = readFileSync(new URL("../../fixtures/greenbook/fill-page-1.json", import.meta.url), "utf8");
const INPUT = { order: "product_id", dir: "asc", start: 0, length: 20, search: "" } as const;

async function run(status: number, body: string, input: Record<string, unknown> = INPUT) {
  const { ports } = await makeTestPorts();
  const reader = createMemoryReader({ hosts: ["greenbook.nafdac.gov.ng"] });
  reader.put(() => true, status, body);
  ports.reader = reader;
  const r = await fetchGreenbookPage.execute(input as never, { stripId: "t", ports });
  return { r, url: new URL(reader.requests[0] ?? "https://x/") };
}

test("api.nafdac.fetchPage: a recorded page comes back with its total and rows", async () => {
  const { r, url } = await run(200, page);
  assert.equal(r.ok && r.value.total, 9146);
  assert.equal(r.ok && r.value.rows.length, 20);
  assert.equal(url.hostname, "greenbook.nafdac.gov.ng");
  assert.equal(url.searchParams.get(`columns[${url.searchParams.get("order[0][column]")}][data]`), "product_id");
  assert.equal(url.searchParams.get("order[0][dir]"), "asc");
});

test("api.nafdac.fetchPage: sort by updated_at, and a search for a number", async () => {
  const { url } = await run(200, page, { ...INPUT, order: "updated_at", dir: "desc", search: "A6-0457" });
  assert.equal(url.searchParams.get(`columns[${url.searchParams.get("order[0][column]")}][data]`), "updated_at");
  assert.equal(url.searchParams.get("search[value]"), "A6-0457");
});

const statuses: [number, string, string, boolean][] = [
  [429, "slow down", "rate_limited", true],
  [500, "error", "upstream", true],
  [503, "maintenance", "upstream", true],
  [403, "blocked", "unauthorized", false],
  [404, "gone", "upstream", false],
  [200, "<html>maintenance</html>", "upstream", true],
  [200, JSON.stringify({ hello: "world" }), "upstream", true],
];
for (const [status, body, kind, retryable] of statuses) {
  test(`api.nafdac.fetchPage: ${status} ${body.slice(0, 20)} is ${kind}`, async () => {
    const { r } = await run(status, body);
    assert.equal(!r.ok && r.error.kind, kind);
    assert.equal(!r.ok && r.error.retryable, retryable);
  });
}

test("api.nafdac.fetchPage: a page longer than 500 is refused before any request", async () => {
  const { r } = await run(200, page, { ...INPUT, length: 501 });
  assert.equal(!r.ok && r.error.kind, "validation");
});
