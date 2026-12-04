// Test ports for this feature: real adapters, a fixed clock, a memory logger and the three products collections.
// No demo data is added here: a test saves what it needs through the `products.save` strip, so it also tests that strip.

import { defineFeature } from "../../lib/feature.ts";
import { makeTestPorts as makeGenericTestPorts } from "../../test-utils/ports.ts";
import type { DatabaseKind } from "../../test-utils/ports.ts";
import { collections } from "./domain.ts";

export { DATABASE_KINDS } from "../../test-utils/ports.ts";
export type { DatabaseKind };

const testFeature = defineFeature({ name: "products", collections });

export const makeTestPorts = (options: { database?: DatabaseKind; env?: string } = {}) =>
  makeGenericTestPorts({ ...options, features: [testFeature] });
