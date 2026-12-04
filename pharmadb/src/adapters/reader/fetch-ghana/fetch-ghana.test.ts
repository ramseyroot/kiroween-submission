import assert from "node:assert/strict";
import { test } from "node:test";
import { runReaderContract } from "../contract.test.ts";
import { errorMap } from "./errors.ts";
import { createGhanaReader, GHANA_HOSTS } from "./index.ts";

// The contract suite builds a reader that has no insecure host, so the test lists none.
runReaderContract("reader/fetch-ghana", () => {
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
    reader: createGhanaReader({ hosts: ["allowed.example"], insecureHosts: [], fetch: fake, userAgent: "test" }),
    serve: (url, status, body) => answers.set(url, { status, body }),
    fail: (url) => answers.set(url, "fail"),
    lastHeaders: () => headers,
  };
});

test("reader/fetch-ghana: by default it reaches the Ghana FDA host only, and skips the certificate check there only", async () => {
  const calls: string[] = [];
  const reader = createGhanaReader({
    insecureGet: async (url) => {
      calls.push(url);
      return { status: 200, text: "{}" };
    },
  });
  assert.deepEqual(GHANA_HOSTS, ["verifypermit.fdaghana.gov.gh"]);
  const ghana = await reader.getJson("https://verifypermit.fdaghana.gov.gh/publicsearch", { allowInsecureTls: true });
  assert.equal(ghana.ok, true);
  const other = await reader.getJson("https://greenbook.nafdac.gov.ng/", { allowInsecureTls: true });
  assert.equal(!other.ok && other.error.kind, "forbidden");
  assert.equal(calls.length, 1);
});

test("reader/fetch-ghana: unmapped failures are unexpected", () => {
  assert.equal(errorMap.map(new Error("x")), "unexpected");
});
