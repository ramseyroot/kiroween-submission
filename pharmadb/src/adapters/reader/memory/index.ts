// The memory adapter: answers from pages put in by a test, with the same error kinds as the fetch adapter. Offline.
// A URL with no page put in is a 404. `put` keeps a page for every later request; `serveOnce` answers one request.

import { portError } from "../../../lib/port-error.ts";
import { err, ok } from "../../../lib/result.ts";
import type { Result } from "../../../lib/result.ts";
import type { ReadOptions, RegisterReader } from "../../../ports/reader.ts";

const NAME = "reader/memory";

type Answer = { status: number; body: string } | { fail: true };

export type MemoryReader = RegisterReader & {
  /** Every later request whose URL `match` accepts gets this answer, newest `put` first. */
  put(match: (url: URL) => boolean, status: number, body: string): void;
  serveOnce(url: string, answer: Answer): void;
  /** Every URL asked for, in order. */
  readonly requests: string[];
  readonly lastHeaders: Record<string, string>;
};

export function createMemoryReader(options: { hosts: readonly string[]; insecureHosts?: readonly string[] }): MemoryReader {
  const once = new Map<string, Answer[]>();
  const rules: { match: (url: URL) => boolean; answer: Answer }[] = [];
  const requests: string[] = [];
  let lastHeaders: Record<string, string> = {};
  return {
    name: "memory",
    requests,
    get lastHeaders() {
      return lastHeaders;
    },
    put(match, status, body) {
      rules.unshift({ match, answer: { status, body } });
    },
    serveOnce(url, answer) {
      once.set(url, [...(once.get(url) ?? []), answer]);
    },
    async getJson(url: string, read: ReadOptions = {}): Promise<Result<unknown>> {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return err(portError("validation", NAME, "the URL is not valid"));
      }
      if (!options.hosts.includes(parsed.hostname)) return err(portError("forbidden", NAME, `host ${parsed.hostname} is not allowed`));
      if (read.allowInsecureTls && !(options.insecureHosts ?? []).includes(parsed.hostname)) return err(portError("forbidden", NAME, `skipping the certificate check is not allowed for ${parsed.hostname}`));
      requests.push(url);
      lastHeaders = Object.fromEntries(Object.entries(read.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
      const queued = once.get(url);
      const answer = queued?.shift() ?? rules.find((r) => r.match(parsed))?.answer ?? { status: 404, body: "not found" };
      if ("fail" in answer) return err(portError("network", NAME, `could not reach ${parsed.hostname}`, { retryable: true }));
      if (answer.status < 200 || answer.status > 299) {
        const kind = answer.status === 429 ? "rate_limited" : answer.status === 401 || answer.status === 403 ? "unauthorized" : "upstream";
        return err(portError(kind, NAME, `${parsed.hostname} answered ${answer.status}`, { retryable: answer.status === 429 || answer.status >= 500 }));
      }
      try {
        return ok(JSON.parse(answer.body) as unknown);
      } catch {
        return err(portError("upstream", NAME, `${parsed.hostname} answered ${answer.status} with a body that is not JSON`, { retryable: true }));
      }
    },
  };
}
