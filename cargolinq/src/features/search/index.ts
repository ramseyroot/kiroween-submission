// The public surface of the search feature. Code outside the feature imports from here, and only from here.
// The page and the Server Actions are not exported: route stubs import the page file directly.

export { searchFeature } from "./feature.ts";
export type { Card, Filters, Page, SearchResult } from "./domain.ts";
export { aiSearch } from "./strips/search.ai.strip.ts";
export { runSearch } from "./strips/search.run.strip.ts";
export { aiEndpoint, searchEndpoint } from "./api.ts";
