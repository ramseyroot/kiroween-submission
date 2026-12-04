// A D1 binding built on node:sqlite, for tests only. It lets the contract suite run the real adapter code without
// workerd. It copies the parts of D1 the adapter relies on: errors that read like D1's, `batch` as one
// transaction, and `meta.changes`. It does NOT prove D1's own behaviour: one run in workerd does that (task 4).

import { DatabaseSync } from "node:sqlite";
import type { D1Like, D1Param, D1Result, D1Statement } from "./d1-types.ts";

/** D1 puts "D1_ERROR:" in front of the SQLite message and the SQLite result name after it. */
function asD1Error(thrown: unknown): Error {
  const message = thrown instanceof Error ? thrown.message : String(thrown);
  const code = (thrown as { errcode?: unknown } | null)?.errcode;
  const name = typeof code === "number" && (code & 0xff) === 19 ? "SQLITE_CONSTRAINT" : "SQLITE_ERROR";
  return new Error(`D1_ERROR: ${message}: ${name}`);
}

export type D1Double = D1Like & {
  /** Counts the queries the adapter sent (a batch counts as one), for tests of the query budget. */
  queries: number;
};

export function createD1Double(path = ":memory:"): D1Double {
  const db = new DatabaseSync(path);
  const double: D1Double = {
    queries: 0,
    prepare(sql: string): D1Statement {
      const make = (params: D1Param[]): D1Statement => ({
        bind: (...values) => make(values),
        async run() {
          double.queries++;
          return execute(sql, params);
        },
        async all<T>() {
          double.queries++;
          return execute(sql, params) as D1Result<T>;
        },
        async first<T>() {
          double.queries++;
          const r = execute(sql, params);
          return ((r.results ?? [])[0] ?? null) as T | null;
        },
        // Used by batch only.
        ...({ __exec: () => execute(sql, params) } as object),
      });
      return make([]);
    },
    async batch(statements) {
      double.queries++;
      const out: D1Result[] = [];
      db.exec("BEGIN");
      try {
        for (const s of statements) out.push((s as unknown as { __exec: () => D1Result }).__exec());
        db.exec("COMMIT");
      } catch (thrown) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw thrown;
      }
      return out;
    },
  };

  function execute(sql: string, params: D1Param[]): D1Result {
    try {
      const stmt = db.prepare(sql);
      if (/^\s*(select|pragma)/i.test(sql)) {
        const rows = stmt.all(...params) as Record<string, unknown>[];
        return { success: true, results: rows, meta: { changes: 0 } };
      }
      const r = stmt.run(...params);
      return { success: true, results: [], meta: { changes: Number(r.changes) } };
    } catch (thrown) {
      throw asD1Error(thrown);
    }
  }

  return double;
}
