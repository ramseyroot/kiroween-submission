// The two endpoints of the products feature. The route stubs in `src/app/api/v1/` hand them to the pipeline,
// which checks the API key, the rate limits and the plan, and counts each request.

import type { Endpoint } from "../../lib/http.ts";
import type { LookupResult, SearchResult } from "./domain.ts";
import { lookupProduct } from "./strips/products.lookup.strip.ts";
import { searchProducts } from "./strips/products.search.strip.ts";

/** The two path parts after `/products/`. The reg number may hold an encoded slash, so split before decoding. */
function lookupInput(request: Request): { country: string; regNo: string } {
  const parts = new URL(request.url).pathname.split("/").filter((p) => p !== "");
  const at = parts.lastIndexOf("products");
  const decode = (s: string | undefined): string => {
    try {
      return decodeURIComponent(s ?? "");
    } catch {
      return "";
    }
  };
  return { country: decode(parts[at + 1]), regNo: decode(parts[at + 2]) };
}

/** `GET /api/v1/products/{country}/{regNo}`: is this number in the register copy we hold. */
export const lookupEndpoint: Endpoint<{ country: string; regNo: string }, LookupResult> = {
  name: "products.lookup",
  auth: "key",
  input: (request) => lookupInput(request),
  strip: lookupProduct,
};

/**
 * `GET /api/v1/public/search?q=&country=&category=`: the same search, without an API key, for the check page.
 * The pipeline limits an anonymous caller per IP address (20 a minute) and does not count it in any account's usage.
 */
export const publicSearchEndpoint: Endpoint<{ q: string; country?: string | null; category?: string | null }, SearchResult> = {
  name: "products.publicSearch",
  auth: "none",
  input: (request) => {
    const params = new URL(request.url).searchParams;
    return { q: params.get("q") ?? "", country: params.get("country"), category: params.get("category") };
  },
  strip: searchProducts,
};

/** `GET /api/v1/search?q=&country=&category=`: find products. `country` is required. */
export const searchEndpoint: Endpoint<{ q: string; country?: string | null; category?: string | null }, SearchResult> = {
  name: "products.search",
  auth: "key",
  input: (request) => {
    const params = new URL(request.url).searchParams;
    return { q: params.get("q") ?? "", country: params.get("country"), category: params.get("category") };
  },
  strip: searchProducts,
};
