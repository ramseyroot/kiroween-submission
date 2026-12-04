// Reads every record of a collection, one page at a time, up to a cap. The database port lists by id only, so the
// list and the search sort and filter in code (companies design 1).

import { err, ok } from "../../lib/result.ts";
import type { Result } from "../../lib/result.ts";
import type { DbReader, DbRecord } from "../../ports/database.ts";
import { LOAD_CAP } from "./domain.ts";

export async function readAllRecords(reader: DbReader, cap: number = LOAD_CAP): Promise<Result<DbRecord[]>> {
  const all: DbRecord[] = [];
  let cursor: string | undefined;
  while (all.length < cap) {
    const page = await reader.list({ ...(cursor ? { cursor } : {}), limit: Math.min(200, cap - all.length) });
    if (!page.ok) return err(page.error);
    all.push(...page.value.items);
    if (page.value.nextCursor === null) break;
    cursor = page.value.nextCursor;
  }
  return ok(all);
}
