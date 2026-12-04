import { ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { CollectionDef } from "../../../../ports/database.ts";
import {
  GREENBOOK_LINKED,
  GREENBOOK_PRODUCT_FIELDS,
  GREENBOOK_SKIPPED,
  GreenbookPageSchema,
  NAFDAC_APPLICANTS,
  NAFDAC_CATEGORIES,
  NAFDAC_FORMS,
  NAFDAC_INGREDIENTS,
  NAFDAC_PRODUCTS,
  NAFDAC_ROUTES,
  nafdacRecordId,
  sha256,
  SplitRowsSchema,
} from "../../domain.ts";
import type { FlatRecord } from "../../domain.ts";

type Scalar = string | number | boolean | null;

/** A value as the collection's field type wants it. Greenbook sends some ids as text; the copy keeps the declared type. */
function asField(def: CollectionDef, field: string, value: unknown): Scalar {
  if (value === undefined || value === null) return null;
  const type = def.fields[field]?.type;
  if (type === "number") {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : null;
  }
  if (type === "boolean") return Boolean(value);
  return typeof value === "string" ? value : typeof value === "object" ? JSON.stringify(value) : String(value);
}

const LINK_DEFS: Record<keyof typeof GREENBOOK_LINKED, CollectionDef> = {
  ingredient: NAFDAC_INGREDIENTS,
  form: NAFDAC_FORMS,
  route: NAFDAC_ROUTES,
  applicant: NAFDAC_APPLICANTS,
  product_category: NAFDAC_CATEGORIES,
};

const KNOWN_TOP = new Set<string>([...GREENBOOK_PRODUCT_FIELDS, ...GREENBOOK_SKIPPED, ...Object.keys(GREENBOOK_LINKED)]);

/**
 * Splits Greenbook rows into the six copy tables (requirement 1.1 to 1.5). Each field keeps Greenbook's name, except
 * `NAFDAC`, which is stored as `nafdac`. A field Greenbook sends that is not known is named in `unknownFields`
 * (requirement 1.7). Each product gets a hash of its stored fields and its linked objects, so an unchanged row can be
 * skipped.
 */
export const splitGreenbookRows = defineStep({
  name: "pure.nafdac.splitRows",
  class: "pure",
  input: GreenbookPageSchema,
  output: SplitRowsSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["unexpected"],
  run: (input) => {
    const unknown = new Set<string>();
    const products: FlatRecord[] = [];
    const linked: Record<keyof typeof GREENBOOK_LINKED, Map<string, FlatRecord>> = {
      ingredient: new Map(),
      form: new Map(),
      route: new Map(),
      applicant: new Map(),
      product_category: new Map(),
    };
    let skipped = 0;
    for (const row of input.rows) {
      for (const key of Object.keys(row)) if (!KNOWN_TOP.has(key)) unknown.add(key);
      const rawId = row.product_id;
      const productId = typeof rawId === "number" || (typeof rawId === "string" && rawId.trim() !== "") ? Number(rawId) : Number.NaN;
      const nafdac = typeof row.NAFDAC === "string" ? row.NAFDAC.trim() : "";
      if (!Number.isInteger(productId) || productId <= 0 || nafdac === "") {
        skipped++;
        continue;
      }
      const product: FlatRecord = { id: nafdacRecordId(productId) };
      for (const field of GREENBOOK_PRODUCT_FIELDS) {
        const name = field === "NAFDAC" ? "nafdac" : field;
        product[name] = asField(NAFDAC_PRODUCTS, name, row[field]);
      }
      const linkedForHash: Record<string, unknown> = {};
      for (const [key, link] of Object.entries(GREENBOOK_LINKED) as [keyof typeof GREENBOOK_LINKED, (typeof GREENBOOK_LINKED)[keyof typeof GREENBOOK_LINKED]][]) {
        const obj = row[key];
        if (obj === null || obj === undefined || typeof obj !== "object") continue;
        const source = obj as Record<string, unknown>;
        for (const k of Object.keys(source)) if (!(link.fields as readonly string[]).includes(k)) unknown.add(`${key}.${k}`);
        const sourceId = source[link.idField];
        if (sourceId === null || sourceId === undefined || String(sourceId) === "") continue;
        const def = LINK_DEFS[key];
        const record: FlatRecord = { id: String(sourceId) };
        for (const f of link.fields) if (f !== "id") record[f] = asField(def, f, source[f]);
        linked[key].set(record.id, record);
        linkedForHash[key] = record;
      }
      product.hash = sha256(JSON.stringify([product, linkedForHash]));
      products.push(product);
    }
    return ok({
      total: input.total,
      products,
      ingredients: [...linked.ingredient.values()],
      forms: [...linked.form.values()],
      routes: [...linked.route.values()],
      categories: [...linked.product_category.values()],
      applicants: [...linked.applicant.values()],
      unknownFields: [...unknown].sort(),
      skipped,
    });
  },
});
