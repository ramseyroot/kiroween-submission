import { err, ok } from "../../../../lib/result.ts";
import type { Result } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { BatchOp, DbRecord, Scalar } from "../../../../ports/database.ts";
import { categoryOfGreenbook, cleanGreenbookName, SplitRowsSchema, statusOfGreenbook, StoredSchema } from "../../domain.ts";
import type { FlatRecord, ProductInput } from "../../domain.ts";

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

const text = (v: Scalar | undefined): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

/**
 * Saves one page of the copy (requirement 1). A linked record or a product is created when new and updated when any
 * field changed; an unchanged product (same hash) writes nothing (requirement 3.3). The writes go in batches of 50.
 * It returns the products that are new or changed, as index entries for `products.save` (requirement 3.1), and the
 * page's id range and newest `updated_at`, which the jobs use to know where to stop.
 */
export const storeGreenbookPage = defineStep({
  name: "db.nafdac.store",
  class: "db",
  input: SplitRowsSchema,
  output: StoredSchema,
  permissions: {
    reads: ["nafdac_products", "nafdac_ingredients", "nafdac_forms", "nafdac_routes", "nafdac_categories", "nafdac_applicants"],
    writes: ["nafdac_products", "nafdac_ingredients", "nafdac_forms", "nafdac_routes", "nafdac_categories", "nafdac_applicants"],
    storage: [],
  },
  errors: ["validation", "conflict", "network", "unexpected"],
  uses: ["database", "clock"],
  run: async (input, ctx) => {
    const now = ctx.clock.now();
    const ops: BatchOp[] = [];

    const linkedTables = [
      ["nafdac_ingredients", input.ingredients],
      ["nafdac_forms", input.forms],
      ["nafdac_routes", input.routes],
      ["nafdac_categories", input.categories],
      ["nafdac_applicants", input.applicants],
    ] as const;
    for (const [collection, records] of linkedTables) {
      const stored = await mapLimited(records, (r) => ctx.database.read(collection).get(r.id));
      if (!stored.ok) return err(stored.error);
      records.forEach((record, i) => {
        const before = stored.value[i] ?? null;
        const { id, ...fields } = record;
        if (before === null) ops.push({ op: "create", collection, record: { id, ...fields } });
        else if (differs(before, record)) ops.push({ op: "update", collection, id, patch: fields });
      });
    }

    const storedProducts = await mapLimited(input.products, (p) => ctx.database.read("nafdac_products").get(p.id));
    if (!storedProducts.ok) return err(storedProducts.error);
    const byId = <T extends FlatRecord>(list: readonly T[]) => new Map(list.map((r) => [r.id, r]));
    const ingredients = byId(input.ingredients);
    const forms = byId(input.forms);
    const routes = byId(input.routes);
    const categories = byId(input.categories);
    const applicants = byId(input.applicants);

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
      if (before === null) ops.push({ op: "create", collection: "nafdac_products", record: { id, ...record } });
      else ops.push({ op: "update", collection: "nafdac_products", id, patch: record });
      const ingredient = ingredients.get(String(product.ingredient_id ?? ""));
      const category = categories.get(String(product.product_category_id ?? ""));
      changed.push({
        country: "NG",
        regNo: String(product.nafdac),
        name: cleanGreenbookName(String(product.product_name)) || String(product.nafdac),
        category: categoryOfGreenbook(text(category?.name)),
        synonym: text(ingredient?.synonym),
        categoryId: product.product_category_id === null || product.product_category_id === undefined ? null : String(product.product_category_id),
        ingredients: text(ingredient?.ingredient_name),
        form: text(forms.get(String(product.form_id ?? ""))?.name),
        strength: text(product.strength),
        roa: text(routes.get(String(product.route_id ?? ""))?.name),
        applicant: text(applicants.get(String(product.applicant_id ?? ""))?.name),
        approvedOn: text(product.approval_date),
        expiresOn: text(product.expiry_date),
        status: statusOfGreenbook(text(product.status)),
        source: "nafdac",
        sourceUrl: `https://greenbook.nafdac.gov.ng/products/details/${String(product.product_id)}`,
        fetchedAt: now,
        tlsVerified: true,
        raw: JSON.stringify({ table: "nafdac_products", id }),
      });
    });

    for (let i = 0; i < ops.length; i += CHUNK) {
      const done = await ctx.database.batch(ops.slice(i, i + CHUNK));
      if (!done.ok) return err(done.error);
    }

    const ids = input.products.map((p) => Number(p.product_id)).filter(Number.isFinite);
    const updated = input.products.map((p) => text(p.updated_at)).filter((u): u is string => u !== null && !u.startsWith("-"));
    return ok({
      changed,
      unchanged,
      writes: ops.length,
      lowestId: ids.length === 0 ? null : Math.min(...ids),
      highestId: ids.length === 0 ? null : Math.max(...ids),
      newestUpdatedAt: updated.length === 0 ? null : updated.sort().at(-1)!,
      oldestUpdatedAt: updated.length === 0 ? null : updated[0]!,
      ids: input.products.map((p) => p.id),
      known,
      unknownFields: input.unknownFields,
      total: input.total,
      rows: input.products.length + input.skipped,
    });
  },
});
