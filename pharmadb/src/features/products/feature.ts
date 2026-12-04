import { defineFeature } from "../../lib/feature.ts";
import { err, makeError, ok } from "../../lib/result.ts";
import { runStrip } from "../../lib/strip.ts";
import { SEED_ALIASES, SEED_PRODUCTS } from "./seed-data.ts";
import { collections } from "./domain.ts";
import { GHANA_COLLECTIONS } from "./ghana-domain.ts";
import { saveProduct } from "./strips/products.save.strip.ts";

/**
 * What the products feature tells the app: its collections and the local test data.
 * `seed` saves the 30 test products through `products.save` (so they are searchable) and adds the aliases.
 * It is safe to run twice, and it refuses to run in prod.
 */
export const productsFeature = defineFeature({
  name: "products",
  collections: [...collections, ...GHANA_COLLECTIONS],
  seed: async (ports) => {
    if (ports.env === "prod") {
      return err(makeError("forbidden", "products.seed", ports.ids.next(), "test products are never added in prod"));
    }
    for (const product of SEED_PRODUCTS) {
      const saved = await runStrip(saveProduct, ports, product);
      if (!saved.ok) return err(saved.error);
    }
    for (const alias of SEED_ALIASES) {
      const existing = await ports.database.read("aliases").get(alias.term);
      if (!existing.ok) return err(existing.error);
      if (existing.value === null) {
        const created = await ports.database.write("aliases").create({ id: alias.term, term: alias.term, sameAs: alias.sameAs });
        if (!created.ok) return err(created.error);
      }
    }
    return ok(undefined);
  },
});
