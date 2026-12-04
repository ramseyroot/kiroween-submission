// Builds the app's ports once per server process: the active profile, migrated collections, and demo data for `local`.
// Server only. Nothing in components or steps imports this file.

import type { D1Like } from "../adapters/database/d1/d1-types.ts";
import { composeOrThrow } from "../config/compose.ts";
import type { Composed } from "../config/compose.ts";
import type { FeatureModule } from "../lib/feature.ts";
import { readWorkerEnv } from "./cloudflare-env.ts";
import { features } from "./features.ts";

export type Runtime = Composed;

type Env = Record<string, string | undefined>;

/**
 * Composes the ports for the profile in `env.APP_ENV` and prepares the database for `list` (the app's features by
 * default; tests pass their own, so this file's tests do not depend on any feature).
 * Each feature's demo data is added when the profile is `local`, or when APP_SEED=1. Never in `prod`. Seeds are idempotent.
 */
export async function createRuntime(
  env: Env,
  list: readonly FeatureModule[] = features,
  bindings: { d1?: D1Like } = {},
): Promise<Runtime> {
  const composed = composeOrThrow({ env, llmRules: list.flatMap((f) => f.llmDemoRules ?? []), ...(bindings.d1 === undefined ? {} : { d1: bindings.d1 }) });
  const { ports, profile } = composed;

  const migrated = await ports.database.migrate(list.flatMap((f) => f.collections));
  if (!migrated.ok) throw new Error(`database migration failed: ${migrated.error.message}`);

  const wantSeed = profile.env === "local" || env.APP_SEED === "1";
  if (wantSeed && profile.env !== "prod") {
    for (const feature of list) {
      const seeded = await feature.seed?.(ports);
      if (seeded && !seeded.ok) throw new Error(`seeding "${feature.name}" failed: ${seeded.error.message}`);
    }
  }
  return composed;
}

const KEY = Symbol.for("skeleton.runtime");
// Tests of a feature pass their own list, so they still work while the feature is disabled in the app's list.
let featuresForTests: readonly FeatureModule[] | null = null;
type Holder = { [KEY]?: Promise<Runtime> };

/**
 * In a Worker the variables (APP_ENV and so on) and the D1 binding come from the Worker's `env`, over `process.env`.
 * Anywhere else `readWorkerEnv()` gives null and only `process.env` is used.
 */
async function startRuntime(): Promise<Runtime> {
  const worker = await readWorkerEnv();
  const env: Env = { ...(typeof process === "undefined" ? {} : process.env), ...(worker?.vars ?? {}) };
  return createRuntime(env, featuresForTests ?? features, worker?.d1 === undefined ? {} : { d1: worker.d1 });
}

/** One runtime per process. It survives hot reloads in development. */
export function getRuntime(): Promise<Runtime> {
  const holder = globalThis as Holder;
  holder[KEY] ??= startRuntime().catch((error: unknown) => {
    holder[KEY] = undefined;
    throw error;
  });
  return holder[KEY];
}

/** For tests. Pass a list to build the next runtime from those features instead of the app's list. */
export function resetRuntime(list?: readonly FeatureModule[]): void {
  featuresForTests = list ?? null;
  (globalThis as Holder)[KEY] = undefined;
}
