import { defineStrip } from "../../../lib/strip.ts";
import { expandAliases } from "../steps/db/products.expandAliases.ts";
import { findCandidates } from "../steps/db/products.findCandidates.ts";
import { parseSearch } from "../steps/pure/products.parseSearch.ts";
import { rankProducts } from "../steps/pure/products.rank.ts";

/**
 * products.search: find products by name, brand, ingredient or registration number, forgiving mistakes.
 *
 * Trigger:     `GET /api/v1/search?q=&country=&category=`, input `{ q, country?, category? }`.
 * End states:  success   -> `{ results }`: up to 20 products with `score` and `matchedOn`. No match is an empty list.
 *              user error -> a toast: an empty or too long query, an unknown country or category.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: none.
 */
export const searchProducts = defineStrip({
  name: "products.search",
  budget: { reads: ["aliases", "products", "product_tokens"], writes: [], storage: [] },
  steps: [parseSearch, expandAliases, findCandidates, rankProducts],
  invalidates: [],
  routing: {
    "pure.products.parseSearch": { validation: "toast" },
    "db.products.expandAliases": { network: "retry:2" },
    "db.products.findCandidates": { network: "retry:2" },
    "*": "abort",
  },
});
