import { err, ok } from "../../../../lib/result.ts";
import type { Result } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { BatchOp, DbRecord, Scalar } from "../../../../ports/database.ts";
import type { FlatRecord, ProductInput } from "../../domain.ts";
import { categoryOfGhana, GHANA_URL, GhanaSplitSchema, GhanaStoredSchema, realDate, statusOfGhana } from "../../ghana-domain.ts";

const CHUNK = 50;
const PARALLEL = 8;

/** Runs `fn` over `items`, at most PARALLEL at a time, and stops at the first error. */
async function mapLimited<T, R>(items: readonly T[], fn: (item: T) => Promise<Result<R>>): Promise<Result<R[]>> {
  const out: R[] = new Array(items.length);
  let next = 0;
  let failed: Result<R[]> | null = null;
  const worker = async () => {
    while (failed === null && next < items.length) {
      const i = next++;
      const r = await fn(items[i]!);
      if (!r.ok) failed = err(r.error);
      else out[i] = r.value;
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, worker));
  return failed ?? ok(out);
}

/** True when a stored record differs from the new one in any of the new one's fields. */
const differs = (stored: DbRecord, record: FlatRecord): boolean => Object.entries(record).some(([k, v]) => k !== "id" && (stored[k] ?? null) !== (v ?? null));

const text = (v: Scalar | undefined): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

/**
 * Saves one page of the Ghana FDA copy (requirement 1). A client or a product is created when new and updated when
 * any field changed; an unchanged product (same hash) writes nothing (requirement 4.6). The writes go in batches of
 * 50. It returns the products that are new or changed, as index entries for `products.save` (requirement 4.1), and
 * the record ids of the page, which the fill uses to count what it holds.
 */
export const storeGhanaPage = defineStep({
  name: "db.ghana.store",
  class: "db",
  input: GhanaSplitSchema,
  output: GhanaStoredSchema,
  permissions: { reads: ["ghana_products", "ghana_clients"], writes: ["ghana_products", "ghana_clients"], storage: [] },
  errors: ["validation", "conflict", "network", "unexpected"],
  uses: ["database", "clock"],
  run: async (input, ctx) => {
    const now = ctx.clock.now();
    const ops: BatchOp[] = [];

    const storedClients = await mapLimited(input.clients, (c) => ctx.database.read("ghana_clients").get(c.id));
    if (!storedClients.ok) return err(storedClients.error);
    input.clients.forEach((client, i) => {
      const before = storedClients.value[i] ?? null;
      const { id, ...fields } = client;
      if (before === null) ops.push({ op: "create", collection: "ghana_clients", record: { id, ...fields } });
      else if (differs(before, client)) ops.push({ op: "update", collection: "ghana_clients", id, patch: fields });
    });

    const storedProducts = await mapLimited(input.products, (p) => ctx.database.read("ghana_products").get(p.id));
    if (!storedProducts.ok) return err(storedProducts.error);
    const clients = new Map(input.clients.map((c) => [c.id, c]));

    const changed: ProductInput[] = [];
    let unchanged = 0;
    let known = 0;
    input.products.forEach((product, i) => {
      const before = storedProducts.value[i] ?? null;
      if (before !== null) known++;
      if (before !== null && before.hash === product.hash && (before.missing_since ?? null) === null) {
        unchanged++;
        return;
      }
      const { id, ...fields } = product;
      const record = { ...fields, fetched_at: now, missing_since: null };
      if (before === null) ops.push({ op: "create", collection: "ghana_products", record: { id, ...record } });
      else ops.push({ op: "update", collection: "ghana_products", id, patch: record });
      const regNo = String(product.registration_number).trim();
      const client = clients.get(String(product.client_id ?? ""));
      changed.push({
        country: "GH",
        regNo,
        name: text(product.product_name) ?? regNo,
        category: categoryOfGhana(text(product.product_category)),
        synonym: text(product.generic_name),
        categoryId: null,
        ingredients: text(product.active_ingredient),
        form: text(product.dosage_form_indication),
        strength: text(product.strength),
        roa: null,
        applicant: text(client?.client_name),
        approvedOn: realDate(text(product.registration_date)),
        expiresOn: realDate(text(product.expiry_date)),
        status: statusOfGhana(text(product.status)),
        source: "ghana-fda",
        sourceUrl: GHANA_URL,
        fetchedAt: now,
        tlsVerified: false,
        raw: JSON.stringify({ table: "ghana_products", id }),
      });
    });

    for (let i = 0; i < ops.length; i += CHUNK) {
      const done = await ctx.database.batch(ops.slice(i, i + CHUNK));
      if (!done.ok) return err(done.error);
    }

    return ok({
      changed,
      unchanged,
      writes: ops.length,
      ids: input.products.map((p) => p.id),
      known,
      unknownFields: input.unknownFields,
      idMismatch: input.idMismatch,
      total: input.total,
      filtered: input.filtered,
      rows: input.products.length + input.skipped,
    });
  },
});
