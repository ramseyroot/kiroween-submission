import { defineStrip } from "../../../lib/strip.ts";
import { getProductById } from "../steps/db/products.getById.ts";
import { parseLookup } from "../steps/pure/products.parseLookup.ts";

/**
 * products.lookup: check one registration number.
 *
 * Trigger:     `GET /api/v1/products/{country}/{regNo}`, input `{ country, regNo }`.
 * End states:  success   -> `{ result: "found", product, message }` or `{ result: "not_found", message }`.
 *                           Not found is a success: it only means the number is not in our copy.
 *              user error -> a toast: an unknown country or an empty number.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: none.
 */
export const lookupProduct = defineStrip({
  name: "products.lookup",
  budget: { reads: ["products"], writes: [], storage: [] },
  steps: [parseLookup, getProductById],
  invalidates: [],
  routing: {
    "pure.products.parseLookup": { validation: "toast" },
    "db.products.getById": { network: "retry:2" },
    "*": "abort",
  },
});
