import { defineFeature } from "../../lib/feature.ts";
import { collections } from "./domain.ts";
import { seedCompanies } from "./seed.ts";

/** What the companies feature tells the app: its collections and its demo data. The API parts are added by a later task. */
export const companiesFeature = defineFeature({
  name: "companies",
  collections,
  seed: seedCompanies,
});
