// Contract suite for the RegisterReader port. Each adapter's test gives a harness that can make the "server" answer
// a URL with a status and a body, so the same cases run offline for every adapter.

import assert from "node:assert/strict";
import { test } from "node:test";
import type { RegisterReader } from "../../ports/reader.ts";

export type ReaderHarness = {
  /** A reader built to reach `allowed.example` only, with no insecure host. */
  reader: RegisterReader;
  /** The next request to `url` gets this answer. `body` is sent as text. */
  serve(url: string, status: number, body: string): void;
  /** The next request to `url` fails at the network level. */
  fail(url: string): void;
  /** The headers of the last request the server saw, lower-case names. */
  lastHeaders(): Record<string, string>;
};

const URL_OK = "https://allowed.example/?start=0";

export function runReaderContract(name: string, make: () => ReaderHarness): void {
  test(`${name}: a JSON body comes back parsed`, async () => {
    const h = make();
    h.serve(URL_OK, 200, JSON.stringify({ recordsTotal: 2, data: [{ a: 1 }] }));
    const r = await h.reader.getJson(URL_OK);
    assert.deepEqual(r.ok && r.value, { recordsTotal: 2, data: [{ a: 1 }] });
  });

  test(`${name}: the headers asked for are sent`, async () => {
    const h = make();
    h.serve(URL_OK, 200, "{}");
    await h.reader.getJson(URL_OK, { headers: { "X-Requested-With": "XMLHttpRequest" } });
    assert.equal(h.lastHeaders()["x-requested-with"], "XMLHttpRequest");
  });

  test(`${name}: another host is forbidden before any request`, async () => {
    const h = make();
    const r = await h.reader.getJson("https://other.example/");
    assert.equal(!r.ok && r.error.kind, "forbidden");
  });

  test(`${name}: a bad URL is validation`, async () => {
    const h = make();
    const r = await h.reader.getJson("not a url");
    assert.equal(!r.ok && r.error.kind, "validation");
  });

  test(`${name}: skipping the certificate check is forbidden for a host not listed as insecure`, async () => {
    const h = make();
    h.serve(URL_OK, 200, "{}");
    const r = await h.reader.getJson(URL_OK, { allowInsecureTls: true });
    assert.equal(!r.ok && r.error.kind, "forbidden");
  });

  test(`${name}: 5xx is retryable upstream, 429 retryable rate_limited, 401 and 403 unauthorized`, async () => {
    for (const [status, kind] of [[401, "unauthorized"], [403, "unauthorized"]] as const) {
      const h = make();
      h.serve(URL_OK, status, "no");
      const r = await h.reader.getJson(URL_OK);
      assert.equal(!r.ok && r.error.kind, kind, String(status));
    }
    for (const [status, kind] of [[500, "upstream"], [503, "upstream"], [429, "rate_limited"]] as const) {
      const h = make();
      h.serve(URL_OK, status, "busy");
      const r = await h.reader.getJson(URL_OK);
      assert.equal(!r.ok && r.error.kind, kind, String(status));
      assert.equal(!r.ok && r.error.retryable, true, String(status));
      assert.match(!r.ok ? r.error.message : "", new RegExp(String(status)));
    }
  });

  test(`${name}: 404 is an upstream error that is not retried`, async () => {
    const h = make();
    h.serve(URL_OK, 404, "nope");
    const r = await h.reader.getJson(URL_OK);
    assert.equal(!r.ok && r.error.kind, "upstream");
    assert.equal(!r.ok && r.error.retryable, false);
  });

  test(`${name}: a body that is not JSON is upstream`, async () => {
    const h = make();
    h.serve(URL_OK, 200, "<html>maintenance</html>");
    const r = await h.reader.getJson(URL_OK);
    assert.equal(!r.ok && r.error.kind, "upstream");
  });

  test(`${name}: a network failure is network, retryable`, async () => {
    const h = make();
    h.fail(URL_OK);
    const r = await h.reader.getJson(URL_OK);
    assert.equal(!r.ok && r.error.kind, "network");
    assert.equal(!r.ok && r.error.retryable, true);
  });
}
