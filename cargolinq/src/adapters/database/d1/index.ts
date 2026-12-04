import type { Clock } from "../../../ports/clock.ts";
import type {
  BatchOp,
  CollectionDef,
  Database,
  DbReader,
  DbRecord,
  DbWriter,
  FieldDef,
  NewRecord,
  Page,
  Scalar,
} from "../../../ports/database.ts";
import { portError } from "../../../lib/port-error.ts";
import { err, ok } from "../../../lib/result.ts";
import type { ErrorKind, Result } from "../../../lib/result.ts";
import type { D1Like, D1Param, D1Statement } from "./d1-types.ts";
import { errorMap } from "./errors.ts";

// D1 Database adapter for Cloudflare Workers. Same table layout as the SQLite adapter: one table per collection,
// id TEXT PRIMARY KEY, createdAt, updatedAt, and one typed column per declared field (booleans are stored as 0/1).
// Unique fields get UNIQUE indexes on the normalized stored value, indexed fields get plain indexes. Table and
// column names are checked against NAME_RE and always double-quoted. Values only travel as bound parameters.
// Collection definitions are kept in the _collections table.
// Differences from the SQLite adapter, because D1 has no interactive transactions: an update returns its row from a
// two-statement batch, and `batch` checks every operation before it sends one atomic D1 batch (see runBatch).
// This file imports nothing from `node:*` and nothing from Cloudflare packages: the binding is passed in.
// The validation helpers below are repeated from the other adapters on purpose: each adapter folder stands alone,
// and the contract suite catches any drift.

const ADAPTER = "database/d1";
const NAME_RE = /^[a-z][A-Za-z0-9_]*$/;
const RESERVED = new Set(["id", "createdat", "updatedat"]);
const RESERVED_EXACT = new Set(["id", "createdAt", "updatedAt"]);
const FIELD_TYPES = new Set(["string", "number", "boolean"]);
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function fail(kind: ErrorKind, message: string): Result<never> {
  return err(portError(kind, ADAPTER, message, { retryable: false }));
}

function fieldKey(f: FieldDef): string {
  return JSON.stringify([f.type, f.optional === true, f.unique === true, f.indexed === true, f.normalize ?? null]);
}

function cleanField(f: FieldDef): FieldDef {
  const out: FieldDef = { type: f.type };
  if (f.optional === true) out.optional = true;
  if (f.unique === true) out.unique = true;
  if (f.indexed === true) out.indexed = true;
  if (f.normalize === "lower") out.normalize = "lower";
  return out;
}

/** Validates the defs and merges them with what exists. Returns the full definition of every collection named. */
function planMigration(defs: unknown, existing: ReadonlyMap<string, CollectionDef>): Result<CollectionDef[]> {
  if (!Array.isArray(defs)) return fail("validation", "migrate needs an array of collection definitions");
  const known = new Map<string, string>();
  for (const name of existing.keys()) known.set(name.toLowerCase(), name);
  const inCall = new Set<string>();
  const out: CollectionDef[] = [];
  for (const raw of defs as unknown[]) {
    if (typeof raw !== "object" || raw === null) return fail("validation", "a collection definition must be an object");
    const d = raw as { name?: unknown; fields?: unknown };
    if (typeof d.name !== "string" || !NAME_RE.test(d.name)) {
      return fail("validation", `invalid collection name ${JSON.stringify(d.name)}: use ${NAME_RE.source}`);
    }
    const prior = known.get(d.name.toLowerCase());
    if (prior !== undefined && prior !== d.name) {
      return fail("validation", `collection "${d.name}" clashes with "${prior}" (names are unique ignoring case)`);
    }
    if (inCall.has(d.name)) return fail("validation", `collection "${d.name}" is defined twice`);
    inCall.add(d.name);
    known.set(d.name.toLowerCase(), d.name);
    if (typeof d.fields !== "object" || d.fields === null) {
      return fail("validation", `collection "${d.name}" needs a fields object`);
    }
    const merged: Record<string, FieldDef> = {};
    const old = existing.get(d.name);
    for (const [fname, f] of Object.entries(d.fields as Record<string, FieldDef>)) {
      const where = `${d.name}.${fname}`;
      if (!NAME_RE.test(fname)) return fail("validation", `invalid field name "${where}": use ${NAME_RE.source}`);
      if (RESERVED.has(fname.toLowerCase())) return fail("validation", `field name "${where}" is reserved`);
      if (typeof f !== "object" || f === null || !FIELD_TYPES.has(f.type)) {
        return fail("validation", `field "${where}" needs a type of string, number or boolean`);
      }
      if (f.normalize !== undefined && (f.normalize !== "lower" || f.type !== "string")) {
        return fail("validation", `field "${where}": normalize "lower" applies to string fields only`);
      }
      const clean = cleanField(f);
      const before = old?.fields[fname];
      if (before !== undefined && fieldKey(before) !== fieldKey(clean)) {
        return fail("validation", `field "${where}" already exists with a different definition`);
      }
      if (old !== undefined && before === undefined && clean.optional !== true) {
        return fail("validation", `field "${where}" is added to an existing collection, so it must be optional`);
      }
      merged[fname] = clean;
    }
    if (old !== undefined) {
      for (const [fname, f] of Object.entries(old.fields)) if (merged[fname] === undefined) merged[fname] = f;
    }
    const lowers = new Set<string>();
    for (const fname of Object.keys(merged)) {
      const low = fname.toLowerCase();
      if (lowers.has(low)) return fail("validation", `collection "${d.name}" has fields that differ only by case: "${fname}"`);
      lowers.add(low);
    }
    out.push({ name: d.name, fields: merged });
  }
  return ok(out);
}

function checkScalar(fname: string, f: FieldDef, v: unknown): string | null {
  if (v === null) return f.optional === true ? null : `field "${fname}" is required`;
  if (typeof v !== f.type) return `field "${fname}" must be a ${f.type}`;
  if (f.type === "number" && !Number.isFinite(v)) return `field "${fname}" must be a finite number`;
  return null;
}

function normalized(f: FieldDef, v: Scalar): Scalar {
  return f.normalize === "lower" && typeof v === "string" ? v.toLowerCase() : v;
}

function describeOp(op: BatchOp): string {
  if (typeof op !== "object" || op === null) return String(op);
  const o = op as { op?: unknown; collection?: unknown; id?: unknown; record?: { id?: unknown } | null };
  const id = o.op === "create" ? o.record?.id : o.id;
  return `${String(o.op)} ${String(o.collection)} ${String(id)}`;
}


type Row = Record<string, unknown>;

function q(name: string): string {
  if (!NAME_RE.test(name)) throw new Error(`refusing to quote unsafe identifier ${JSON.stringify(name)}`);
  return `"${name}"`;
}

const COLUMN_TYPE = { string: "TEXT", number: "REAL", boolean: "INTEGER" } as const;

function toParam(v: Scalar): D1Param {
  return typeof v === "boolean" ? (v ? 1 : 0) : v;
}

function fromRow(def: CollectionDef, row: Row): DbRecord {
  const rec: DbRecord = { id: row.id as string, createdAt: row.createdAt as string, updatedAt: row.updatedAt as string };
  for (const [fname, f] of Object.entries(def.fields)) {
    const raw = row[fname];
    rec[fname] = raw === null || raw === undefined ? null : f.type === "boolean" ? raw !== 0 : (raw as string | number);
  }
  return rec;
}

// Cursors are the base64url of the last id. Written with btoa and TextEncoder, because Node-only globals are not available in Workers.
function cursorOf(id: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(id)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function idOfCursor(cursor: unknown): string | null {
  if (typeof cursor !== "string" || cursor === "") return null;
  try {
    const bin = atob(cursor.replace(/-/g, "+").replace(/_/g, "/"));
    const id = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    return id !== "" && cursorOf(id) === cursor ? id : null;
  } catch {
    return null;
  }
}

function thrownToResult(thrown: unknown): Result<never> {
  const kind = errorMap.map(thrown);
  const message = thrown instanceof Error ? thrown.message : "unexpected failure";
  return err(portError(kind, ADAPTER, message, { cause: thrown }));
}

/** Runs `fn` and turns anything it throws into a Result error through the error map. */
async function guard<T>(fn: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await fn();
  } catch (thrown) {
    return thrownToResult(thrown);
  }
}

/** D1 allows 100 bound parameters per statement. Lookups by id or value are cut into pieces of this size. */
const CHUNK = 90;

function chunks<T>(items: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += CHUNK) out.push(items.slice(i, i + CHUNK));
  return out;
}

type Built = { stmt: D1Statement; values: Record<string, Scalar> };

export function createD1Database(deps: { clock: Clock; binding: D1Like }): Database {
  const { clock, binding } = deps;
  const defs = new Map<string, CollectionDef>();
  let ready = false;

  const stmt = (sql: string, params: D1Param[] = []): D1Statement => binding.prepare(sql).bind(...params);

  async function ensureReady(): Promise<void> {
    if (ready) return;
    await stmt('CREATE TABLE IF NOT EXISTS "_collections" (name TEXT PRIMARY KEY, def TEXT NOT NULL)').run();
    ready = true;
  }

  async function reloadDefs(): Promise<void> {
    await ensureReady();
    const rows = (await stmt('SELECT name, def FROM "_collections"').all<Row>()).results ?? [];
    defs.clear();
    for (const row of rows) defs.set(row.name as string, JSON.parse(row.def as string) as CollectionDef);
  }

  async function resolve(collection: string): Promise<Result<CollectionDef>> {
    let def = defs.get(collection);
    if (def === undefined) {
      await reloadDefs(); // another Worker may have migrated it
      def = defs.get(collection);
    }
    return def === undefined ? fail("validation", `collection not migrated: ${JSON.stringify(collection)}`) : ok(def);
  }

  function buildCreate(def: CollectionDef, collection: string, record: unknown): Result<Built & { rec: DbRecord }> {
    if (typeof record !== "object" || record === null) return fail("validation", "record must be an object");
    const input = record as Record<string, unknown>;
    if (typeof input.id !== "string" || input.id === "") return fail("validation", "record needs a non-empty text id");
    for (const key of Object.keys(input)) {
      if (key === "id") continue;
      if (RESERVED_EXACT.has(key)) return fail("validation", `field "${key}" is reserved`);
      if (def.fields[key] === undefined) return fail("validation", `unknown field "${key}" in ${collection}`);
    }
    const names = Object.keys(def.fields);
    const values: Record<string, Scalar> = {};
    const params: D1Param[] = [];
    for (const fname of names) {
      const f = def.fields[fname] as FieldDef;
      const raw = input[fname] === undefined ? null : input[fname];
      const problem = checkScalar(fname, f, raw);
      if (problem !== null) return fail("validation", `${problem} in ${collection}`);
      const value = normalized(f, raw as Scalar);
      values[fname] = value;
      params.push(toParam(value));
    }
    const now = clock.now();
    const columns = ["id", "createdAt", "updatedAt", ...names].map(q).join(", ");
    const marks = ["?", "?", "?", ...names.map(() => "?")].join(", ");
    const sql = `INSERT INTO ${q(collection)} (${columns}) VALUES (${marks})`;
    return ok({ stmt: stmt(sql, [input.id, now, now, ...params]), values, rec: { id: input.id, createdAt: now, updatedAt: now, ...values } });
  }

  function buildUpdate(def: CollectionDef, collection: string, id: string, patch: unknown): Result<Built> {
    if (typeof patch !== "object" || patch === null) return fail("validation", "patch must be an object");
    const sets: string[] = [`${q("updatedAt")} = ?`];
    const params: D1Param[] = [clock.now()];
    const values: Record<string, Scalar> = {};
    for (const [key, raw] of Object.entries(patch as Record<string, unknown>)) {
      if (RESERVED_EXACT.has(key)) return fail("validation", `field "${key}" is reserved and cannot be patched`);
      const f = def.fields[key];
      if (f === undefined) return fail("validation", `unknown field "${key}" in ${collection}`);
      const problem = checkScalar(key, f, raw);
      if (problem !== null) return fail("validation", `${problem} in ${collection}`);
      const value = normalized(f, raw as Scalar);
      values[key] = value;
      sets.push(`${q(key)} = ?`);
      params.push(toParam(value));
    }
    return ok({ stmt: stmt(`UPDATE ${q(collection)} SET ${sets.join(", ")} WHERE "id" = ?`, [...params, id]), values });
  }

  const buildDelete = (collection: string, id: string): D1Statement => stmt(`DELETE FROM ${q(collection)} WHERE "id" = ?`, [id]);

  const selectById = (collection: string, id: string): D1Statement => stmt(`SELECT * FROM ${q(collection)} WHERE "id" = ?`, [id]);

  // -------------------------------------------------------------------------
  // Single operations

  async function create(collection: string, record: unknown): Promise<Result<DbRecord>> {
    const d = await resolve(collection);
    if (!d.ok) return d;
    const built = buildCreate(d.value, collection, record);
    if (!built.ok) return built;
    // A duplicate id or unique value makes D1 throw a constraint error, which the error map turns into conflict.
    await built.value.stmt.run();
    return ok(built.value.rec);
  }

  async function update(collection: string, id: string, patch: unknown): Promise<Result<DbRecord>> {
    const d = await resolve(collection);
    if (!d.ok) return d;
    const built = buildUpdate(d.value, collection, id, patch);
    if (!built.ok) return built;
    const [changed, selected] = await binding.batch([built.value.stmt, selectById(collection, id)]);
    if (Number(changed?.meta.changes ?? 0) === 0) return fail("not_found", `${collection} has no record ${id}`);
    const row = (selected?.results ?? [])[0] as Row | undefined;
    return row === undefined ? fail("unexpected", `${collection} ${id} missing after update`) : ok(fromRow(d.value, row));
  }

  async function remove(collection: string, id: string): Promise<Result<void>> {
    const d = await resolve(collection);
    if (!d.ok) return d;
    const changed = await buildDelete(collection, id).run();
    return Number(changed.meta.changes ?? 0) === 0 ? fail("not_found", `${collection} has no record ${id}`) : ok(undefined);
  }

  function reader(collection: string): DbReader {
    return {
      async get(id) {
        return guard(async () => {
          const d = await resolve(collection);
          if (!d.ok) return d;
          const row = await selectById(collection, id).first<Row>();
          return ok(row === null ? null : fromRow(d.value, row));
        });
      },
      async findBy(field, value) {
        return guard(async () => {
          const d = await resolve(collection);
          if (!d.ok) return d;
          const f = d.value.fields[field];
          if (f === undefined) return fail("validation", `unknown field "${field}" in ${collection}`);
          if (f.unique !== true && f.indexed !== true) {
            return fail("validation", `field "${field}" is not indexed, so findBy cannot use it`);
          }
          const problem = checkScalar(field, { ...f, optional: true }, value);
          if (problem !== null) return fail("validation", `${problem} in findBy`);
          const wanted = toParam(normalized(f, value));
          const rows =
            wanted === null
              ? await stmt(`SELECT * FROM ${q(collection)} WHERE ${q(field)} IS NULL ORDER BY "id"`).all<Row>()
              : await stmt(`SELECT * FROM ${q(collection)} WHERE ${q(field)} = ? ORDER BY "id"`, [wanted]).all<Row>();
          return ok((rows.results ?? []).map((row) => fromRow(d.value, row)));
        });
      },
      async list(options) {
        return guard(async () => {
          const d = await resolve(collection);
          if (!d.ok) return d;
          const limit = options?.limit ?? DEFAULT_LIMIT;
          if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
            return fail("validation", `limit must be a whole number from 1 to ${MAX_LIMIT}`);
          }
          let after: string | null = null;
          if (options?.cursor !== undefined) {
            after = idOfCursor(options.cursor);
            if (after === null) return fail("validation", "bad cursor");
          }
          const found =
            after === null
              ? await stmt(`SELECT * FROM ${q(collection)} ORDER BY "id" LIMIT ?`, [limit + 1]).all<Row>()
              : await stmt(`SELECT * FROM ${q(collection)} WHERE "id" > ? ORDER BY "id" LIMIT ?`, [after, limit + 1]).all<Row>();
          const rows = found.results ?? [];
          const items = rows.slice(0, limit).map((row) => fromRow(d.value, row));
          const last = items[items.length - 1];
          const page: Page = { items, nextCursor: rows.length > limit && last ? cursorOf(last.id) : null };
          return ok(page);
        });
      },
    };
  }

  function writer(collection: string): DbWriter {
    return {
      async create(record: NewRecord) {
        return guard(() => create(collection, record));
      },
      async update(id, patch) {
        return guard(() => update(collection, id, patch));
      },
      async delete(id) {
        return guard(() => remove(collection, id));
      },
    };
  }

  // -------------------------------------------------------------------------
  // Batch
  //
  // D1 runs a batch as one transaction, but a failed batch names no statement, and an UPDATE or DELETE that matches
  // no row is not a failure. So the adapter checks every operation first, against the stored rows (read in a few
  // queries, not one per operation) and against the effects of the earlier operations in the same batch. That finds
  // the first failing operation exactly, with the kind a single operation would give. Only then is the batch sent.
  // A write from another Worker between the check and the send can still make D1 refuse the batch: that failure is
  // reported through the error map, without an operation number.

  type Planned =
    | { i: number; op: BatchOp; kind: "create"; collection: string; def: CollectionDef; id: string; stmt: D1Statement; values: Record<string, Scalar>; rec: DbRecord }
    | { i: number; op: BatchOp; kind: "update"; collection: string; def: CollectionDef; id: string; stmt: D1Statement; values: Record<string, Scalar> }
    | { i: number; op: BatchOp; kind: "delete"; collection: string; def: CollectionDef; id: string; stmt: D1Statement };

  const opFail = (i: number, op: BatchOp, kind: ErrorKind, message: string): Result<never> =>
    err(portError(kind, ADAPTER, `op ${i} (${describeOp(op)}): ${kind} - ${message}`, { retryable: false }));

  async function runBatch(ops: unknown): Promise<Result<void>> {
    if (!Array.isArray(ops)) return fail("validation", "batch needs an array of operations");
    if (ops.length === 0) return ok(undefined);

    // 1. Build and check each operation by itself.
    const planned: Planned[] = [];
    for (const [i, raw] of ops.entries()) {
      const op = raw as BatchOp;
      const o = raw as Partial<Record<string, unknown>> | null;
      if (o === null || typeof o !== "object") return opFail(i, op, "validation", "operation must be an object");
      if (typeof o.collection !== "string") return opFail(i, op, "validation", "operation needs a collection name");
      const d = await resolve(o.collection);
      if (!d.ok) return opFail(i, op, d.error.kind, d.error.message);
      if (o.op === "create") {
        const built = buildCreate(d.value, o.collection, o.record);
        if (!built.ok) return opFail(i, op, built.error.kind, built.error.message);
        planned.push({ i, op, kind: "create", collection: o.collection, def: d.value, id: built.value.rec.id, stmt: built.value.stmt, values: built.value.values, rec: built.value.rec });
      } else if (o.op === "update") {
        if (typeof o.id !== "string") return opFail(i, op, "validation", "update needs an id");
        const built = buildUpdate(d.value, o.collection, o.id, o.patch);
        if (!built.ok) return opFail(i, op, built.error.kind, built.error.message);
        planned.push({ i, op, kind: "update", collection: o.collection, def: d.value, id: o.id, stmt: built.value.stmt, values: built.value.values });
      } else if (o.op === "delete") {
        if (typeof o.id !== "string") return opFail(i, op, "validation", "delete needs an id");
        planned.push({ i, op, kind: "delete", collection: o.collection, def: d.value, id: o.id, stmt: buildDelete(o.collection, o.id) });
      } else {
        return opFail(i, op, "validation", `unknown operation ${JSON.stringify(o.op)}`);
      }
    }

    // 2. Read what the operations touch: rows by id, and rows holding a unique value that an operation writes.
    const base = new Map<string, Map<string, DbRecord>>();
    const rowsOf = (collection: string): Map<string, DbRecord> => {
      let m = base.get(collection);
      if (m === undefined) base.set(collection, (m = new Map()));
      return m;
    };
    const idsByCollection = new Map<string, Set<string>>();
    const valuesByField = new Map<string, { collection: string; field: string; values: Set<D1Param> }>();
    for (const p of planned) {
      let ids = idsByCollection.get(p.collection);
      if (ids === undefined) idsByCollection.set(p.collection, (ids = new Set()));
      ids.add(p.id);
      if (p.kind === "delete") continue;
      for (const [field, value] of Object.entries(p.values)) {
        if (p.def.fields[field]?.unique !== true || value === null) continue;
        const key = `${p.collection}\u0000${field}`;
        let entry = valuesByField.get(key);
        if (entry === undefined) valuesByField.set(key, (entry = { collection: p.collection, field, values: new Set() }));
        entry.values.add(toParam(value));
      }
    }
    const defOf = (collection: string): CollectionDef => planned.find((p) => p.collection === collection)?.def as CollectionDef;
    for (const [collection, ids] of idsByCollection) {
      for (const piece of chunks([...ids])) {
        const rows = await stmt(`SELECT * FROM ${q(collection)} WHERE "id" IN (${piece.map(() => "?").join(", ")})`, piece).all<Row>();
        for (const row of rows.results ?? []) rowsOf(collection).set(row.id as string, fromRow(defOf(collection), row));
      }
    }
    const holders = new Map<string, Set<string>>(); // "collection\0field\0value" to ids that hold it in the database
    for (const { collection, field, values } of valuesByField.values()) {
      for (const piece of chunks([...values])) {
        const rows = await stmt(`SELECT * FROM ${q(collection)} WHERE ${q(field)} IN (${piece.map(() => "?").join(", ")})`, piece).all<Row>();
        for (const row of rows.results ?? []) {
          const rec = fromRow(defOf(collection), row);
          rowsOf(collection).set(rec.id, rec);
          const key = `${collection}\u0000${field}\u0000${String(rec[field])}`;
          let set = holders.get(key);
          if (set === undefined) holders.set(key, (set = new Set()));
          set.add(rec.id);
        }
      }
    }

    // 3. Play the operations in order on top of what was read.
    const shadow = new Map<string, Map<string, DbRecord | null>>();
    const current = (collection: string, id: string): DbRecord | null => {
      const s = shadow.get(collection);
      if (s !== undefined && s.has(id)) return s.get(id) ?? null;
      return base.get(collection)?.get(id) ?? null;
    };
    const put = (collection: string, id: string, rec: DbRecord | null): void => {
      let s = shadow.get(collection);
      if (s === undefined) shadow.set(collection, (s = new Map()));
      s.set(id, rec);
    };
    /** The id of another record that holds this unique value after the earlier operations, or null. */
    const holderOf = (collection: string, field: string, value: Scalar, self: string): string | null => {
      for (const id of holders.get(`${collection}\u0000${field}\u0000${String(value)}`) ?? []) {
        if (id === self) continue;
        const cur = current(collection, id);
        if (cur !== null && cur[field] === value) return id;
      }
      for (const [id, rec] of shadow.get(collection) ?? []) {
        if (id !== self && rec !== null && rec[field] === value) return id;
      }
      return null;
    };
    for (const p of planned) {
      const cur = current(p.collection, p.id);
      if (p.kind === "create") {
        if (cur !== null) return opFail(p.i, p.op, "conflict", `${p.collection} already has a record ${p.id}`);
        for (const [field, value] of Object.entries(p.values)) {
          if (p.def.fields[field]?.unique === true && value !== null && holderOf(p.collection, field, value, p.id) !== null) {
            return opFail(p.i, p.op, "conflict", `${p.collection}.${field} must be unique`);
          }
        }
        put(p.collection, p.id, p.rec);
      } else if (p.kind === "update") {
        if (cur === null) return opFail(p.i, p.op, "not_found", `${p.collection} has no record ${p.id}`);
        for (const [field, value] of Object.entries(p.values)) {
          if (p.def.fields[field]?.unique === true && value !== null && holderOf(p.collection, field, value, p.id) !== null) {
            return opFail(p.i, p.op, "conflict", `${p.collection}.${field} must be unique`);
          }
        }
        put(p.collection, p.id, { ...cur, ...p.values, updatedAt: clock.now() });
      } else {
        if (cur === null) return opFail(p.i, p.op, "not_found", `${p.collection} has no record ${p.id}`);
        put(p.collection, p.id, null);
      }
    }

    // 4. Send everything in one batch: all of it is applied, or none.
    await binding.batch(planned.map((p) => p.stmt));
    return ok(undefined);
  }

  // -------------------------------------------------------------------------
  // Migration

  function indexStatements(def: CollectionDef, fieldNames: string[]): D1Statement[] {
    const out: D1Statement[] = [];
    for (const fname of fieldNames) {
      const f = def.fields[fname] as FieldDef;
      if (f.unique !== true && f.indexed !== true) continue;
      const index = q(`ix_${def.name.length}_${def.name}_${fname}`);
      const kind = f.unique === true ? "UNIQUE INDEX" : "INDEX";
      out.push(stmt(`CREATE ${kind} IF NOT EXISTS ${index} ON ${q(def.name)} (${q(fname)})`));
    }
    return out;
  }

  function migrationStatements(plan: CollectionDef[]): D1Statement[] {
    const out: D1Statement[] = [];
    for (const def of plan) {
      const old = defs.get(def.name);
      const names = Object.keys(def.fields);
      if (old === undefined) {
        const columns = [
          '"id" TEXT PRIMARY KEY',
          '"createdAt" TEXT NOT NULL',
          '"updatedAt" TEXT NOT NULL',
          ...names.map((n) => {
            const f = def.fields[n] as FieldDef;
            return `${q(n)} ${COLUMN_TYPE[f.type]}${f.optional === true ? "" : " NOT NULL"}`;
          }),
        ];
        out.push(stmt(`CREATE TABLE ${q(def.name)} (${columns.join(", ")})`));
        out.push(...indexStatements(def, names));
      } else {
        const added = names.filter((n) => old.fields[n] === undefined);
        for (const n of added) {
          out.push(stmt(`ALTER TABLE ${q(def.name)} ADD COLUMN ${q(n)} ${COLUMN_TYPE[(def.fields[n] as FieldDef).type]}`));
        }
        out.push(...indexStatements(def, added));
        if (added.length === 0) continue; // unchanged: nothing to store
      }
      out.push(stmt('INSERT INTO "_collections" (name, def) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET def = excluded.def', [def.name, JSON.stringify(def)]));
    }
    return out;
  }

  return {
    name: "d1",
    read: reader,
    write: writer,
    async batch(ops) {
      return guard(() => runBatch(ops));
    },
    async health() {
      return guard(async () => {
        await stmt("SELECT 1 AS one").first();
        return ok({ healthy: true as const });
      });
    },
    async migrate(collections) {
      return guard(async () => {
        await reloadDefs();
        const plan = planMigration(collections, defs);
        if (!plan.ok) return plan;
        const statements = migrationStatements(plan.value);
        if (statements.length > 0) await binding.batch(statements);
        await reloadDefs();
        return ok(undefined);
      });
    },
  };
}
