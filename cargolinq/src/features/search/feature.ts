import { defineFeature } from "../../lib/feature.ts";
import type { LlmDemoRule } from "../../lib/feature.ts";
import { collections } from "./domain.ts";

/**
 * Three phrases that work with no model and no key, so the AI box can be tried offline in `local` and `dev`. The runtime
 * gives them to the `canned` adapter. `prod` uses the real model and never sees them. A phrase that matches nothing
 * gets the AI-off notice and the full list.
 */
export const DEMO_RULES: readonly LlmDemoRule[] = [
  { match: /tyres?.*kumasi/i, reply: '{"cargo":"tyres","vehicle":null,"minKg":null,"region":"Ashanti"}' },
  { match: /medicine.*tamale/i, reply: '{"cargo":"drugs","vehicle":null,"minKg":null,"region":"Northern"}' },
  { match: /frozen food.*accra/i, reply: '{"cargo":"food","vehicle":null,"minKg":null,"region":"Greater Accra"}' },
];

/**
 * What the search feature tells the app: its collection and its demo phrases. The feature reads the companies
 * collections, which the companies feature creates.
 */
export const searchFeature = defineFeature({
  name: "search",
  collections,
  llmDemoRules: DEMO_RULES,
});
