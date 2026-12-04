import { defineStrip } from "../../../lib/strip.ts";
import { reindexProduct } from "../steps/db/products.reindex.ts";
import { upsertProduct } from "../steps/db/products.upsert.ts";
import { parseProduct } from "../steps/pure/products.parseProduct.ts";

/**
 * products.save: a product from a scraper or the seed is stored and made searchable.
 *
 * Trigger:     the seed, and later the scrapers, input a product (see `ProductInputSchema`).
 * End states:  success   -> the product as the API shows it.
 *              user error -> a toast: a missing source, source link or fetch time, or a number with no letters or digits.
 *              internal   -> a generic message with the stripId as a reference: database failure.
 * Side effects: `db.products.upsert` writes the product. `db.products.reindex` replaces its 3-letter pieces in one
 *              batch. If the second step fails the product is saved but not searchable, and the strip reports the
 *              failure. Saving the same product again repairs it.
 */
export const saveProduct = defineStrip({
  name: "products.save",
  budget: { reads: ["products", "product_tokens"], writes: ["products", "product_tokens"], storage: [] },
  steps: [parseProduct, upsertProduct, reindexProduct],
  invalidates: [],
  routing: {
    "pure.products.parseProduct": { validation: "toast" },
    "db.products.upsert": { network: "retry:2" },
    "db.products.reindex": { network: "retry:2" },
    "*": "abort",
  },
});
