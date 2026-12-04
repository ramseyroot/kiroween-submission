import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { StepError } from "../../../../lib/result.ts";
import {
  CATEGORIES,
  CategorySchema,
  CheckedSearchSchema,
  COUNTRIES,
  CountrySchema,
  MAX_QUERY_LENGTH,
  SearchRequestSchema,
  cleanText,
  regKeyOf,
  trigramsOf,
  wordsOf,
} from "../../domain.ts";

const fail = (stripId: string, message: string, userMessage: string): StepError =>
  makeError("validation", "pure.products.parseSearch", stripId, message, { audience: "user", userMessage });

/**
 * Checks a search and cleans it: lower case, no accents, single spaces. Works out the words, the reg key form of
 * the query (for an exact number match) and the 3-letter pieces of the words.
 */
export const parseSearch = defineStep({
  name: "pure.products.parseSearch",
  class: "pure",
  input: SearchRequestSchema,
  output: CheckedSearchSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const q = input.q.trim();
    if (q === "") return err(fail(ctx.stripId, "empty query", "Enter a product name or a registration number."));
    if (q.length > MAX_QUERY_LENGTH) {
      return err(fail(ctx.stripId, `query has ${q.length} characters`, `Search text can have up to ${MAX_QUERY_LENGTH} characters.`));
    }
    const searchText = cleanText(q);
    const words = wordsOf(searchText);
    if (words.length === 0) return err(fail(ctx.stripId, "query has no letters or digits", "Enter letters or digits to search for."));

    // Nigeria and Ghana are separate registers, so a search names exactly one of them (requirement 3.6).
    const parsedCountry = CountrySchema.safeParse((input.country ?? "").trim().toUpperCase());
    if (!parsedCountry.success) {
      return err(fail(ctx.stripId, `missing or unknown country "${input.country ?? ""}"`, `Choose a country: ${COUNTRIES.join(", ")}.`));
    }
    const country = parsedCountry.data;
    let category = null;
    if (input.category !== undefined && input.category !== null && input.category.trim() !== "") {
      const parsed = CategorySchema.safeParse(input.category.trim().toLowerCase());
      if (!parsed.success) return err(fail(ctx.stripId, `unknown category "${input.category}"`, `Category must be one of: ${CATEGORIES.join(", ")}.`));
      category = parsed.data;
    }
    const regKey = regKeyOf(q);
    return { q, words, searchText, regKey: regKey.length > 60 ? "" : regKey, country, category, trigrams: trigramsOf(searchText) };
  },
});
