import { ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CandidatesSchema, MAX_RESULTS, SearchResultSchema, allowedEdits, cleanText, editDistance, wordsOf } from "../../domain.ts";
import type { ProductView } from "../../domain.ts";

type Field = "name" | "synonym" | "ingredients";
type Match = { score: number; field: Field; alias: boolean };

const EXACT_NUMBER_SCORE = 1000;
const ALIAS_FACTOR = 0.9;
const PREFIX_SCORE = 80;

/** The words of each field a query word is compared with. */
const fieldWords = (p: ProductView): [Field, string[]][] => [
  ["name", wordsOf(cleanText(p.name))],
  ["synonym", wordsOf(cleanText(p.synonym ?? ""))],
  ["ingredients", wordsOf(cleanText(p.ingredients ?? ""))],
];

/**
 * How well one query word matches the fields: 100 for the same word, 20 less for each mistake allowed by
 * `allowedEdits`. A word under 3 letters only matches a word that starts with it (score 80).
 */
function bestMatch(word: string, fields: [Field, string[]][], alias: boolean): Match | null {
  let best: Match | null = null;
  for (const [field, words] of fields) {
    for (const fw of words) {
      let score = 0;
      if (word.length < 3) {
        if (fw.startsWith(word)) score = PREFIX_SCORE;
      } else {
        const d = editDistance(word, fw);
        if (d <= allowedEdits(word)) score = 100 - 20 * d;
      }
      if (alias) score *= ALIAS_FACTOR;
      if (score > 0 && (best === null || score > best.score)) best = { score, field, alias };
    }
  }
  return best;
}

/**
 * Scores the candidates and returns the best 20, highest first, then by name. The product whose reg number equals
 * the query scores 1000 and comes first. Words with no match score 0 and pull the average down.
 */
export const rankProducts = defineStep({
  name: "pure.products.rank",
  class: "pure",
  input: CandidatesSchema,
  output: SearchResultSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: [],
  run: (input) => {
    const exact = new Set(input.exactIds);
    const hits = [];
    for (const product of input.candidates) {
      if (exact.has(product.id)) {
        hits.push({ ...product, score: EXACT_NUMBER_SCORE, matchedOn: "regNo" as const });
        continue;
      }
      const fields = fieldWords(product);
      let total = 0;
      let top: Match | null = null;
      for (const word of input.words) {
        const direct = bestMatch(word, fields, false);
        const viaAlias = input.aliasWords.map((a) => bestMatch(a, fields, true)).reduce<Match | null>((a, b) => (b !== null && (a === null || b.score > a.score) ? b : a), null);
        const chosen = viaAlias !== null && (direct === null || viaAlias.score > direct.score) ? viaAlias : direct;
        if (chosen === null) continue;
        total += chosen.score;
        if (top === null || chosen.score > top.score) top = chosen;
      }
      if (top === null || input.words.length === 0) continue;
      const score = Math.round((total / input.words.length) * 10) / 10;
      hits.push({ ...product, score, matchedOn: top.alias ? ("alias" as const) : top.field });
    }
    hits.sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1));
    return ok({ results: hits.slice(0, MAX_RESULTS) });
  },
});
