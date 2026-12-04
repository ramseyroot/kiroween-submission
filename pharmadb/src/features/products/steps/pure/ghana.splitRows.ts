import { ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { CollectionDef } from "../../../../ports/database.ts";
import { sha256 } from "../../domain.ts";
import type { FlatRecord } from "../../domain.ts";
import { GHANA_CLIENT_FIELDS, GHANA_CLIENTS, GHANA_PRODUCT_FIELDS, GHANA_PRODUCTS, GHANA_SKIPPED, GhanaPageSchema, GhanaSplitSchema } from "../../ghana-domain.ts";

type Scalar = string | number | boolean | null;

/** A value as the collection's field type wants it. The copy keeps the declared type. */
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

const KNOWN = new Set<string>([...GHANA_PRODUCT_FIELDS, ...GHANA_CLIENT_FIELDS, ...GHANA_SKIPPED]);

/**
 * Splits Ghana FDA rows into the two copy tables (requirement 1). Each field keeps the register's name and is stored
 * as sent. The record id of a product is `product_uuid`, of a client `client_id`. A field the register sends that is
 * not known is named in `unknownFields` (requirement 1.7). A row whose `id` differs from `client_id` is named in
 * `idMismatch`. Each product gets a hash of its stored fields and its client, so an unchanged row can be skipped.
 * Every product is marked `tls_verified` false, because the certificate check was skipped (requirement 3.3).
 */
export const splitGhanaRows = defineStep({
  name: "pure.ghana.splitRows",
  class: "pure",
  input: GhanaPageSchema,
  output: GhanaSplitSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["unexpected"],
  run: (input) => {
    const unknown = new Set<string>();
    const idMismatch: string[] = [];
    const products: FlatRecord[] = [];
    const clients = new Map<string, FlatRecord>();
    let skipped = 0;
    for (const row of input.rows) {
      for (const key of Object.keys(row)) if (!KNOWN.has(key)) unknown.add(key);
      const uuid = typeof row.product_uuid === "string" ? row.product_uuid.trim() : "";
      const regNo = typeof row.registration_number === "string" ? row.registration_number.trim() : "";
      if (uuid === "" || regNo === "") {
        skipped++;
        continue;
      }
      if (row.id !== undefined && row.id !== null && row.id !== row.client_id) idMismatch.push(uuid);
      const product: FlatRecord = { id: uuid };
      for (const field of GHANA_PRODUCT_FIELDS) if (field !== "product_uuid") product[field] = asField(GHANA_PRODUCTS, field, row[field]);
      product.tls_verified = false;

      const clientId = row.client_id === null || row.client_id === undefined ? "" : String(row.client_id);
      let client: FlatRecord | null = null;
      if (clientId !== "") {
        client = { id: clientId };
        for (const field of GHANA_CLIENT_FIELDS) if (field !== "client_id") client[field] = asField(GHANA_CLIENTS, field, row[field]);
        clients.set(clientId, client);
      }
      product.hash = sha256(JSON.stringify([product, client]));
      products.push(product);
    }
    return ok({
      total: input.total,
      filtered: input.filtered,
      products,
      clients: [...clients.values()],
      unknownFields: [...unknown].sort(),
      skipped,
      idMismatch,
    });
  },
});
