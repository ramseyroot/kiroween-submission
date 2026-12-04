// The two endpoints of the search feature. The route stubs in `src/app/api/v1/search/` hand them to the pipeline (rate
// limits, error body, metering).
//
// `GET /api/v1/search` is public. The pipeline gives a public endpoint no account, so a search made here is not saved.
// The search page passes the account itself, and saves.
// `POST /api/v1/search/ai` needs a signed-in account (session or key), because the daily cap is per account.

import type { Endpoint } from "../../lib/http.ts";
import type { SearchResult } from "./domain.ts";
import { aiSearch } from "./strips/search.ai.strip.ts";
import { runSearch } from "./strips/search.run.strip.ts";

type RunInput = { accountId: string | null; name: string | null; cargo: string | null; vehicle: string | null; minKg: string | null; region: string | null; cursor: string | null; limit: number | null };

const param = (params: URLSearchParams, name: string): string | null => {
  const value = params.get(name);
  return value === null || value === "" ? null : value;
};

/** `GET /api/v1/search?name=&cargo=&vehicle=&minKg=&region=&cursor=&limit=`. A limit that is not a number is refused by the strip. */
export const searchEndpoint: Endpoint<RunInput, SearchResult> = {
  name: "search.run",
  auth: "none",
  input: (request) => {
    const params = new URL(request.url).searchParams;
    const limit = param(params, "limit");
    return {
      accountId: null,
      name: param(params, "name"),
      cargo: param(params, "cargo"),
      vehicle: param(params, "vehicle"),
      minKg: param(params, "minKg"),
      region: param(params, "region"),
      cursor: param(params, "cursor"),
      limit: limit === null ? null : Number(limit),
    };
  },
  strip: runSearch,
};

/** `POST /api/v1/search/ai` with `{ "text": "..." }`. A body that is not JSON counts as empty text. */
export const aiEndpoint: Endpoint<{ accountId: string; text: string }, SearchResult> = {
  name: "search.ai",
  auth: "either",
  input: async (request, principal) => {
    let text = "";
    try {
      const body: unknown = await request.json();
      if (typeof body === "object" && body !== null && typeof (body as { text?: unknown }).text === "string") text = (body as { text: string }).text;
    } catch {
      text = "";
    }
    return { accountId: principal.kind === "anonymous" ? "" : principal.accountId, text };
  },
  strip: aiSearch,
};
