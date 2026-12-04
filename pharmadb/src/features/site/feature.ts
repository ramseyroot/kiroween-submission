import { defineFeature } from "../../lib/feature.ts";

/** The site's own pages (Landing, API & services, Docs). They hold no data, so the feature has no collections. */
export const siteFeature = defineFeature({ name: "site", collections: [] });
