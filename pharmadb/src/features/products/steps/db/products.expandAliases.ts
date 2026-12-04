import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedSearchSchema, ExpandedSearchSchema, cleanText, trigramsOf } from "../../domain.ts";

/**
 * Adds the words that mean the same as a query word (`acetaminophen` also means `paracetamol`). The added words
 * are kept apart in `aliasWords`, and `trigrams` now cover both the query and the added words.
 */
export const expandAliases = defineStep({
  name: "db.products.expandAliases",
  class: "db",
  input: CheckedSearchSchema,
  output: ExpandedSearchSchema,
  permissions: { reads: ["aliases"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const added = new Set<string>();
    for (const word of input.words) {
      const found = await ctx.database.read("aliases").findBy("term", word);
      if (!found.ok) return err(found.error);
      for (const row of found.value) {
        const same = cleanText(String(row.sameAs));
        if (same !== "" && !input.words.includes(same)) added.add(same);
      }
    }
    const aliasWords = [...added].sort();
    const trigrams = trigramsOf([input.searchText, ...aliasWords].join(" "));
    return ok({ ...input, aliasWords, trigrams });
  },
});
