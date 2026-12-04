import assert from "node:assert/strict";
import { test } from "node:test";
import { runReaderContract } from "../contract.test.ts";
import { errorMap } from "./errors.ts";
import { createMemoryReader } from "./index.ts";

runReaderContract("reader/memory", () => {
  const reader = createMemoryReader({ hosts: ["allowed.example"] });
  return {
    reader,
    serve: (url, status, body) => reader.serveOnce(url, { status, body }),
    fail: (url) => reader.serveOnce(url, { fail: true }),
    lastHeaders: () => reader.lastHeaders,
  };
});

test("reader/memory: put answers every matching request, and a URL with no page is 404", async () => {
  const reader = createMemoryReader({ hosts: ["allowed.example"] });
  reader.put((u) => u.searchParams.get("start") === "0", 200, "[1]");
  assert.deepEqual((await reader.getJson("https://allowed.example/?start=0")).ok, true);
  assert.deepEqual((await reader.getJson("https://allowed.example/?start=0")).ok, true);
  const miss = await reader.getJson("https://allowed.example/?start=9");
  assert.equal(!miss.ok && miss.error.kind, "upstream");
  assert.equal(reader.requests.length, 3);
});

test("reader/memory: skipping the certificate check works for a listed host only", async () => {
  const reader = createMemoryReader({ hosts: ["weak.example", "good.example"], insecureHosts: ["weak.example"] });
  reader.put(() => true, 200, "{}");
  assert.equal((await reader.getJson("https://weak.example/", { allowInsecureTls: true })).ok, true);
  const other = await reader.getJson("https://good.example/", { allowInsecureTls: true });
  assert.equal(!other.ok && other.error.kind, "forbidden");
});

test("reader/memory: unmapped failures are unexpected", () => {
  assert.equal(errorMap.map(new Error("x")), "unexpected");
});
