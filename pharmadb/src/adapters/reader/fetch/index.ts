// The fetch adapter: one GET with the platform `fetch`, a timeout, and the error kinds of the port.
// Skipping the certificate check is allowed for the hosts named in `insecureHosts` and for no other host. Those
// requests use `node:https` with `rejectUnauthorized: false` for that one request only. Nothing process-wide is
// switched off (never NODE_TLS_REJECT_UNAUTHORIZED). `node:https` is loaded only when such a request is made, so a
// Worker build never needs it.

import { portError } from "../../../lib/port-error.ts";
import { err, ok } from "../../../lib/result.ts";
import type { Result } from "../../../lib/result.ts";
import type { ReadOptions, RegisterReader } from "../../../ports/reader.ts";

const NAME = "reader/fetch";

/** What an insecure request returns: the status and the body text. It throws on a network failure. */
export type InsecureGet = (url: string, headers: Record<string, string>, timeoutMs: number) => Promise<{ status: number; text: string }>;

export type FetchReaderOptions = {
  /** Hosts this reader may reach. */
  hosts: readonly string[];
  /** Hosts that may skip the certificate check. Each must also be in `hosts`. */
  insecureHosts?: readonly string[];
  timeoutMs?: number;
  userAgent?: string;
  /** Defaults to the platform fetch. Tests pass a stand-in. */
  fetch?: typeof fetch;
  /** Defaults to a `node:https` request with the certificate check off. Tests pass a stand-in. */
  insecureGet?: InsecureGet;
};

/** One GET over `node:https` with the certificate check off for this request only. */
const nodeInsecureGet: InsecureGet = async (url, headers, timeoutMs) => {
  const https = await import("node:https");
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers, rejectUnauthorized: false, timeout: timeoutMs }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
};

export function createFetchReader(options: FetchReaderOptions): RegisterReader & { readonly supportsInsecureTls: boolean } {
  const doFetch = options.fetch ?? globalThis.fetch;
  const insecureGet = options.insecureGet ?? nodeInsecureGet;
  const timeoutMs = options.timeoutMs ?? 60_000;
  return {
    name: "fetch",
    supportsInsecureTls: (options.insecureHosts ?? []).length > 0,
    async getJson(url: string, read: ReadOptions = {}): Promise<Result<unknown>> {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return err(portError("validation", NAME, "the URL is not valid"));
      }
      if (!options.hosts.includes(parsed.hostname)) return err(portError("forbidden", NAME, `host ${parsed.hostname} is not allowed`));
      const insecure = read.allowInsecureTls === true;
      if (insecure && !(options.insecureHosts ?? []).includes(parsed.hostname)) {
        return err(portError("forbidden", NAME, `skipping the certificate check is not allowed for ${parsed.hostname}`));
      }
      const headers: Record<string, string> = { accept: "application/json", ...(options.userAgent ? { "user-agent": options.userAgent } : {}), ...(read.headers ?? {}) };
      let status: number;
      let text: string;
      try {
        if (insecure) {
          ({ status, text } = await insecureGet(parsed.toString(), headers, timeoutMs));
        } else {
          const response = await doFetch(parsed.toString(), { headers, signal: AbortSignal.timeout(timeoutMs) });
          status = response.status;
          text = await response.text().catch(() => "");
        }
      } catch (thrown) {
        return err(portError("network", NAME, `could not reach ${parsed.hostname} (${thrown instanceof Error ? thrown.name : "error"})`, { retryable: true }));
      }
      if (status < 200 || status > 299) {
        const kind = status === 429 ? "rate_limited" : status === 401 || status === 403 ? "unauthorized" : "upstream";
        const retryable = status === 429 || status >= 500;
        return err(portError(kind, NAME, `${parsed.hostname} answered ${status}`, { retryable }));
      }
      try {
        return ok(JSON.parse(text) as unknown);
      } catch {
        return err(portError("upstream", NAME, `${parsed.hostname} answered ${status} with a body that is not JSON`, { retryable: true }));
      }
    },
  };
}
