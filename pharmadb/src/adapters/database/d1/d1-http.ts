// A D1 binding over Cloudflare's D1 HTTP API, for code that runs outside a Worker (the register scraper).
// It fits `D1Like`, so the d1 database adapter runs on it unchanged.
//
// - One statement is one POST to /accounts/{account}/d1/database/{database}/query with `{ sql, params }`.
// - `batch` is one POST with `{ batch: [{ sql, params }, ...] }`. D1 runs it in one transaction: checked live on
//   2026-12-03 (a batch whose second insert broke a primary key left the table empty).
// - An error answer throws an Error that reads like the binding's ("D1_ERROR: <message>"), so the d1 error map
//   applies. A 429 or 5xx answer, or a failed request, is retried up to 3 times with a growing pause, then thrown as
//   "D1_ERROR: Network connection lost (<reason>)".
// - The API token is sent only in the Authorization header. It never appears in an error message.

import type { D1Like, D1Param, D1Result, D1Statement } from "./d1-types.ts";

export type D1HttpOptions = {
  accountId: string;
  databaseId: string;
  token: string;
  /** Defaults to the platform fetch. Tests pass a stand-in. */
  fetch?: typeof fetch;
  /** Pause before retry n (1, 2, 3), in ms. Tests pass 0. */
  backoffMs?: (attempt: number) => number;
  /** Called once per HTTP request. For the write budget and tests. */
  onRequest?: () => void;
};

type ApiAnswer = {
  success?: boolean;
  errors?: { code?: number; message?: string }[];
  result?: { results?: Record<string, unknown>[]; success?: boolean; meta?: { changes?: number } }[];
};

type HttpStatement = D1Statement & { readonly sql: string; readonly params: D1Param[] };

const API = "https://api.cloudflare.com/client/v4";

export function createD1Http(options: D1HttpOptions): D1Like & { requests: number } {
  const doFetch = options.fetch ?? globalThis.fetch;
  const backoff = options.backoffMs ?? ((n: number) => 500 * 2 ** (n - 1));
  const url = `${API}/accounts/${encodeURIComponent(options.accountId)}/d1/database/${encodeURIComponent(options.databaseId)}/query`;

  async function send(body: unknown): Promise<NonNullable<ApiAnswer["result"]>> {
    let last = "no answer";
    for (let attempt = 0; attempt <= 3; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, backoff(attempt)));
      http.requests++;
      options.onRequest?.();
      let response: Response;
      try {
        response = await doFetch(url, {
          method: "POST",
          headers: { authorization: `Bearer ${options.token}`, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30_000),
        });
      } catch (thrown) {
        last = thrown instanceof Error ? thrown.name : "request failed";
        continue;
      }
      if (response.status === 429 || response.status >= 500) {
        last = `status ${response.status}`;
        continue;
      }
      let answer: ApiAnswer;
      try {
        answer = (await response.json()) as ApiAnswer;
      } catch {
        throw new Error(`D1_ERROR: the D1 API answered ${response.status} with a body that is not JSON`);
      }
      if (!response.ok || answer.success === false) {
        const message = (answer.errors ?? []).map((e) => e.message ?? "").filter((m) => m !== "").join("; ") || `status ${response.status}`;
        throw new Error(`D1_ERROR: ${message}`);
      }
      return answer.result ?? [];
    }
    throw new Error(`D1_ERROR: Network connection lost (${last})`);
  }

  const toResult = (r: NonNullable<ApiAnswer["result"]>[number] | undefined): D1Result => ({
    success: r?.success ?? true,
    results: r?.results ?? [],
    meta: { changes: Number(r?.meta?.changes ?? 0) },
  });

  const make = (sql: string, params: D1Param[]): HttpStatement => ({
    sql,
    params,
    bind: (...values: D1Param[]) => make(sql, values),
    run: async () => toResult((await send({ sql, params }))[0]),
    all: async <T>() => toResult((await send({ sql, params }))[0]) as D1Result<T>,
    first: async <T>() => (((await send({ sql, params }))[0]?.results ?? [])[0] ?? null) as T | null,
  });

  const http = {
    requests: 0,
    prepare: (sql: string): D1Statement => make(sql, []),
    async batch(statements: D1Statement[]): Promise<D1Result[]> {
      if (statements.length === 0) return [];
      const batch = statements.map((s) => ({ sql: (s as HttpStatement).sql, params: (s as HttpStatement).params }));
      return (await send({ batch })).map(toResult);
    },
  };
  return http;
}
