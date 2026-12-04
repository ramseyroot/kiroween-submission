import assert from "node:assert/strict";
import { test } from "node:test";
import { runReaderContract } from "../contract.test.ts";
import { errorMap } from "./errors.ts";
import { createFetchReader } from "./index.ts";

runReaderContract("reader/fetch", () => {
  const answers = new Map<string, { status: number; body: string } | "fail">();
  let headers: Record<string, string> = {};
  const fake = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    headers = Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    const a = answers.get(url);
    if (a === "fail") throw new TypeError("fetch failed");
    if (a === undefined) return new Response("not found", { status: 404 });
    return new Response(a.body, { status: a.status });
  }) as typeof fetch;
  return {
    reader: createFetchReader({ hosts: ["allowed.example"], fetch: fake, userAgent: "test" }),
    serve: (url, status, body) => answers.set(url, { status, body }),
    fail: (url) => answers.set(url, "fail"),
    lastHeaders: () => headers,
  };
});

test("reader/fetch: says it cannot skip the certificate check unless a host is listed", () => {
  assert.equal(createFetchReader({ hosts: [] }).supportsInsecureTls, false);
  assert.equal(createFetchReader({ hosts: ["a.example"], insecureHosts: ["a.example"] }).supportsInsecureTls, true);
});

test("reader/fetch: the certificate check is skipped for the listed host only, and only when asked", async () => {
  const calls: string[] = [];
  const insecureGet = async (url: string) => {
    calls.push(`insecure ${url}`);
    return { status: 200, text: '{"ok":true}' };
  };
  const fake = (async (input: string | URL | Request) => {
    calls.push(`secure ${String(input)}`);
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
  const reader = createFetchReader({ hosts: ["weak.example", "good.example"], insecureHosts: ["weak.example"], fetch: fake, insecureGet });

  const weak = await reader.getJson("https://weak.example/a", { allowInsecureTls: true });
  assert.deepEqual(weak.ok && weak.value, { ok: true });
  const plain = await reader.getJson("https://weak.example/b");
  assert.equal(plain.ok, true);
  const other = await reader.getJson("https://good.example/c", { allowInsecureTls: true });
  assert.equal(!other.ok && other.error.kind, "forbidden");
  assert.deepEqual(calls, ["insecure https://weak.example/a", "secure https://weak.example/b"]);
});

test("reader/fetch: an insecure request that fails or answers badly maps to the port's kinds", async () => {
  const make = (get: () => Promise<{ status: number; text: string }>) =>
    createFetchReader({ hosts: ["weak.example"], insecureHosts: ["weak.example"], insecureGet: get });
  const down = await make(async () => { throw new Error("timeout"); }).getJson("https://weak.example/", { allowInsecureTls: true });
  assert.equal(!down.ok && down.error.kind, "network");
  const busy = await make(async () => ({ status: 429, text: "" })).getJson("https://weak.example/", { allowInsecureTls: true });
  assert.equal(!busy.ok && busy.error.kind, "rate_limited");
  const html = await make(async () => ({ status: 200, text: "<html>" })).getJson("https://weak.example/", { allowInsecureTls: true });
  assert.equal(!html.ok && html.error.kind, "upstream");
});

test("reader/fetch: unmapped failures are unexpected", () => {
  assert.equal(errorMap.map(new Error("x")), "unexpected");
});
