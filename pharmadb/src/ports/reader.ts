// Register reader port: reads JSON pages from a public register (NAFDAC Greenbook today, Ghana FDA later).
//
// Semantics:
// - `getJson(url, options)` sends one GET and returns the parsed JSON body.
// - The host of `url` must be one the adapter was built to reach. Any other host is `forbidden`, before any request.
// - `allowInsecureTls` skips the certificate check. Only hosts listed as insecure when the adapter was built may use
//   it. Any other host asking for it is `forbidden`.
// - A timeout, a refused connection or a TLS failure is `network`, retryable. 429 is `rate_limited`, retryable.
//   401 and 403 are `unauthorized`. 5xx is `upstream`, retryable. Another non-2xx status is `upstream`, not
//   retryable. The status is in the message. A body that is not JSON is `upstream`.
// - Nothing throws out of `getJson`.
//
// Adapters: fetch (Node or Worker fetch), memory (answers from pages a test put in; offline).

import type { Result } from "../lib/result.ts";

export type ReadOptions = {
  headers?: Record<string, string>;
  allowInsecureTls?: boolean;
};

export interface RegisterReader {
  readonly name: string;
  getJson(url: string, options?: ReadOptions): Promise<Result<unknown>>;
}
