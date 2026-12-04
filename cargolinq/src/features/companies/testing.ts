// Test ports for this feature: real adapters, a fixed clock, a memory logger, and this feature's collections.
// The demo data is left out, so each test starts with an empty directory. `makeSeededTestPorts` adds it.

import { defineFeature } from "../../lib/feature.ts";
import { makeTestPorts as makeGenericTestPorts } from "../../test-utils/ports.ts";
import type { CacheKind, DatabaseKind } from "../../test-utils/ports.ts";
import { companiesFeature } from "./feature.ts";

export { CACHE_KINDS, DATABASE_KINDS } from "../../test-utils/ports.ts";
export type { CacheKind, DatabaseKind };

const withoutSeed = defineFeature({ name: companiesFeature.name, collections: companiesFeature.collections });

type Options = { database?: DatabaseKind; cache?: CacheKind; env?: string };

export const makeTestPorts = (options: Options = {}) => makeGenericTestPorts({ ...options, features: [withoutSeed] });

export const makeSeededTestPorts = (options: Options = {}) => makeGenericTestPorts({ ...options, features: [companiesFeature] });
