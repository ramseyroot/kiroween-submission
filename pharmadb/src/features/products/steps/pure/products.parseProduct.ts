import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import {
  CheckedProductSchema,
  ProductInputSchema,
  cleanText,
  productId,
  regKeyOf,
  sha256,
  trigramsOf,
} from "../../domain.ts";

/**
 * Checks a product and works out what is stored with it: the id, the reg key, a hash of the register fields (for
 * change detection, so `fetchedAt` and `raw` are left out), the search text and its 3-letter pieces.
 * A missing `source`, `sourceUrl` or `fetchedAt` is a validation error from the input schema.
 */
export const parseProduct = defineStep({
  name: "pure.products.parseProduct",
  class: "pure",
  input: ProductInputSchema,
  output: CheckedProductSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const regKey = regKeyOf(input.regNo);
    if (regKey === "") {
      return err(
        makeError("validation", "pure.products.parseProduct", ctx.stripId, "registration number has no letters or digits", {
          audience: "user",
          userMessage: "The registration number must contain letters or digits.",
        }),
      );
    }
    const n = (v: string | null | undefined): string | null => (v === undefined || v === null || v.trim() === "" ? null : v.trim());
    const fields = {
      synonym: n(input.synonym),
      categoryId: n(input.categoryId),
      ingredients: n(input.ingredients),
      form: n(input.form),
      strength: n(input.strength),
      roa: n(input.roa),
      applicant: n(input.applicant),
      approvedOn: n(input.approvedOn),
      expiresOn: n(input.expiresOn),
    };
    const searchText = cleanText([input.name, fields.synonym, fields.ingredients, fields.applicant].filter(Boolean).join(" "));
    const hash = sha256(
      JSON.stringify([
        input.regNo,
        input.name,
        input.category,
        input.status,
        input.source,
        input.sourceUrl,
        input.tlsVerified,
        fields,
      ]),
    );
    return {
      id: productId(input.country, regKey),
      country: input.country,
      regNo: input.regNo,
      regKey,
      name: input.name,
      category: input.category,
      ...fields,
      status: input.status,
      source: input.source,
      sourceUrl: input.sourceUrl,
      fetchedAt: input.fetchedAt,
      tlsVerified: input.tlsVerified,
      hash,
      raw: input.raw,
      searchText,
      tokens: trigramsOf(searchText),
    };
  },
});
