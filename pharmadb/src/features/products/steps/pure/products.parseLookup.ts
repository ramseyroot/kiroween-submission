import { err, makeError } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CheckedLookupSchema, COUNTRIES, CountrySchema, LookupRequestSchema, productId, regKeyOf } from "../../domain.ts";

/** Checks the country (any case) and the registration number (case, dashes and spaces do not matter), and makes the product id. */
export const parseLookup = defineStep({
  name: "pure.products.parseLookup",
  class: "pure",
  input: LookupRequestSchema,
  output: CheckedLookupSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation"],
  run: (input, ctx) => {
    const country = CountrySchema.safeParse(input.country.trim().toUpperCase());
    if (!country.success) {
      return err(
        makeError("validation", "pure.products.parseLookup", ctx.stripId, `unknown country "${input.country}"`, {
          audience: "user",
          userMessage: `Country must be one of: ${COUNTRIES.join(", ")}.`,
        }),
      );
    }
    const regKey = regKeyOf(input.regNo);
    if (regKey === "" || regKey.length > 60) {
      return err(
        makeError("validation", "pure.products.parseLookup", ctx.stripId, "registration number is empty or too long", {
          audience: "user",
          userMessage: "Enter a registration number of up to 60 letters and digits.",
        }),
      );
    }
    return { country: country.data, id: productId(country.data, regKey) };
  },
});
