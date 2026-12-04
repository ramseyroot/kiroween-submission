// The only file that imports `cloudflare:workers`. Inside a Worker it returns the variables and the D1 binding of
// the Worker (`env`). Anywhere else (Node, the tests, `next dev`) the import fails and this returns null.
// Server only.

import type { D1Like } from "../adapters/database/d1/d1-types.ts";

export type WorkerEnv = { vars: Record<string, string>; d1?: D1Like };

function isD1(value: unknown): value is D1Like {
  return typeof value === "object" && value !== null && typeof (value as { prepare?: unknown }).prepare === "function" && typeof (value as { batch?: unknown }).batch === "function";
}

/** Picks the text variables and the `DB` binding out of a Worker `env` object. */
export function workerEnvFrom(env: Record<string, unknown>): WorkerEnv {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) if (typeof value === "string") vars[name] = value;
  return isD1(env.DB) ? { vars, d1: env.DB } : { vars };
}

export async function readWorkerEnv(): Promise<WorkerEnv | null> {
  try {
    // @ts-ignore The module exists only inside workerd, so there are no types for it in Node.
    const mod = (await import("cloudflare:workers")) as { env?: Record<string, unknown> };
    return mod.env === undefined ? null : workerEnvFrom(mod.env);
  } catch {
    return null;
  }
}
