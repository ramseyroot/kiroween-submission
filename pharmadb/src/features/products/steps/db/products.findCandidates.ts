import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { DbRecord } from "../../../../ports/database.ts";
import { COUNTRIES, CandidatesSchema, ExpandedSearchSchema, MAX_CANDIDATES, productId, toView, trigramsOf, wordsOf } from "../../domain.ts";
import type { ProductView } from "../../domain.ts";

/** Products scored at most per search (design section 6). */
const KEEP = 100;

/**
 * Finds the products worth scoring:
 *  - the product whose reg key equals the query, if any (it is returned first by the rank step),
 *  - for a query with no word of 3 letters or more, products with a word that starts with the query,
 *  - otherwise products that share at least half of the 3-letter pieces of any one query word or alias word.
 * Each piece reads at most MAX_CANDIDATES products. The country and category filters are applied here.
 */
export const findCandidates = defineStep({
  name: "db.products.findCandidates",
  class: "db",
  input: ExpandedSearchSchema,
  output: CandidatesSchema,
  permissions: { reads: ["products", "product_tokens"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const countries = input.country === null ? COUNTRIES : [input.country];
    const wanted = (r: DbRecord): boolean => (input.category === null || r.category === input.category) && countries.some((c) => c === r.country);
    const found = new Map<string, DbRecord>();
    const exactIds: string[] = [];

    if (input.regKey !== "") {
      for (const c of countries) {
        const hit = await ctx.database.read("products").get(productId(c, input.regKey));
        if (!hit.ok) return err(hit.error);
        if (hit.value !== null && wanted(hit.value)) {
          found.set(hit.value.id, hit.value);
          exactIds.push(hit.value.id);
        }
      }
    }

    if (input.trigrams.length === 0) {
      // Only short words: match by prefix, scanning each country's products (at most MAX_CANDIDATES each).
      for (const c of countries) {
        const all = await ctx.database.read("products").findBy("country", c);
        if (!all.ok) return err(all.error);
        for (const r of all.value.slice(0, MAX_CANDIDATES)) {
          const words = wordsOf(String(r.searchText));
          if (wanted(r) && input.words.some((w) => words.some((fw) => fw.startsWith(w)))) found.set(r.id, r);
        }
      }
    } else {
      const idsByToken = new Map<string, string[]>();
      for (const token of input.trigrams) {
        const rows = await ctx.database.read("product_tokens").findBy("token", token);
        if (!rows.ok) return err(rows.error);
        idsByToken.set(token, rows.value.slice(0, MAX_CANDIDATES).map((r) => String(r.productId)));
      }
      // A product is a candidate when it shares at least half the pieces of one word. `best` is its best share.
      const best = new Map<string, number>();
      for (const word of [...input.words, ...input.aliasWords]) {
        const pieces = trigramsOf(word);
        if (pieces.length === 0) continue;
        const counts = new Map<string, number>();
        for (const piece of pieces) for (const id of idsByToken.get(piece) ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
        const need = Math.ceil(pieces.length / 2);
        for (const [id, n] of counts) {
          if (n >= need) best.set(id, Math.max(best.get(id) ?? 0, n / pieces.length));
        }
      }
      const ordered = [...best.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, KEEP);
      for (const [id] of ordered) {
        if (found.has(id)) continue;
        const r = await ctx.database.read("products").get(id);
        if (!r.ok) return err(r.error);
        if (r.value !== null && wanted(r.value)) found.set(id, r.value);
      }
    }

    const candidates: ProductView[] = [...found.values()].map(toView);
    return ok({ words: input.words, aliasWords: input.aliasWords, exactIds, candidates });
  },
});
