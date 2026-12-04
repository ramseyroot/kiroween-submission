import { defineFeature } from "../../lib/feature.ts";

/** The product pages: services and developers. They show product text only, so the feature has no collections and no strips. */
export const siteFeature = defineFeature({
  name: "site",
  collections: [],
});
