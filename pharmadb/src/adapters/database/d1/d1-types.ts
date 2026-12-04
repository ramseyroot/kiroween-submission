// The small part of the Cloudflare D1 binding that the adapter uses. Written here so the adapter imports nothing
// from Cloudflare packages and nothing from `node:*`. The real binding (`env.DB`) fits this shape.
// D1 limits to keep in mind: 100 bound parameters per statement, and a Worker may run a limited number of queries
// per request (50 on the free plan), so the adapter keeps the number of queries per call small.

export type D1Param = string | number | null;

export interface D1Result<T = Record<string, unknown>> {
  success: boolean;
  results?: T[];
  meta: { changes?: number };
}

export interface D1Statement {
  bind(...values: D1Param[]): D1Statement;
  run(): Promise<D1Result>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

export interface D1Like {
  prepare(sql: string): D1Statement;
  /** Runs the statements in order, in one transaction: all of them or none. */
  batch(statements: D1Statement[]): Promise<D1Result[]>;
}
