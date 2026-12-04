// Test ports for this feature: real adapters, a fixed clock, a memory logger, this feature's collection, and a copy of
// the three companies collections, because the companies feature may not be imported here (rule R42).
// `tests/e2e/search.test.ts` checks that the copy equals the real definitions.

import type { CannedRule } from "../../adapters/llm/canned/index.ts";
import { defineFeature } from "../../lib/feature.ts";
import { makeTestPorts as makeGenericTestPorts } from "../../test-utils/ports.ts";
import type { DatabaseKind } from "../../test-utils/ports.ts";
import type { CollectionDef } from "../../ports/database.ts";
import { searchFeature } from "./feature.ts";

export { DATABASE_KINDS } from "../../test-utils/ports.ts";
export type { DatabaseKind };

export const COMPANIES_COPY: CollectionDef = {
  name: "companies",
  fields: {
    name: { type: "string" },
    nameKey: { type: "string", unique: true, normalize: "lower" },
    status: { type: "string", indexed: true },
    phones: { type: "string" },
    email: { type: "string", optional: true },
    address: { type: "string", optional: true },
    city: { type: "string" },
    region: { type: "string" },
    accountId: { type: "string", indexed: true, optional: true },
    sourceUrl: { type: "string", optional: true },
    sourceName: { type: "string", optional: true },
    fetchedAt: { type: "string", optional: true },
    source: { type: "string", optional: true },
  },
};
export const VEHICLES_COPY: CollectionDef = {
  name: "vehicles",
  fields: {
    companyId: { type: "string", indexed: true },
    type: { type: "string" },
    capacityKg: { type: "number" },
    volumeM3: { type: "number", optional: true },
    refrigerated: { type: "boolean" },
  },
};
export const SERVICES_COPY: CollectionDef = {
  name: "services",
  fields: {
    companyId: { type: "string", indexed: true },
    cargoTypes: { type: "string" },
    regions: { type: "string" },
    priceRule: { type: "string" },
  },
};

const directoryForTests = defineFeature({ name: "companies-copy", collections: [COMPANIES_COPY, VEHICLES_COPY, SERVICES_COPY] });

type Options = { database?: DatabaseKind; env?: string; llmRules?: readonly CannedRule[] };

export const makeTestPorts = (options: Options = {}) => makeGenericTestPorts({ ...options, features: [searchFeature, directoryForTests] });
