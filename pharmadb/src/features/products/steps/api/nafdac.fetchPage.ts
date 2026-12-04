import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { FetchPageSchema, GREENBOOK_HOST, GreenbookPageSchema } from "../../domain.ts";

// The columns Greenbook's own page asks for, in its order, plus the two the scraper sorts by. DataTables answers with
// every field of each row whatever columns are named; the names only matter for sorting and searching.
const COLUMNS = [
  "product_name",
  "ingredient.ingredient_name",
  "product_category.name",
  "product_category_id",
  "ingredient.synonym",
  "NAFDAC",
  "form.name",
  "route.name",
  "strength",
  "applicant.name",
  "approval_date",
  "status",
  "product_id",
  "updated_at",
] as const;

/**
 * Reads one page of the NAFDAC Greenbook table, sorted by `product_id` or `updated_at`. With `search` it asks for a
 * registration number (the recheck). It returns the rows as Greenbook sent them.
 */
export const fetchGreenbookPage = defineStep({
  name: "api.nafdac.fetchPage",
  class: "api",
  input: FetchPageSchema,
  output: GreenbookPageSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: ["validation", "forbidden", "unauthorized", "rate_limited", "network", "upstream", "unexpected"],
  uses: ["reader"],
  run: async (input, ctx) => {
    const p = new URLSearchParams();
    p.set("draw", "1");
    p.set("start", String(input.start));
    p.set("length", String(input.length));
    p.set("search[value]", input.search);
    p.set("search[regex]", "false");
    p.set("search_ingredient", "");
    COLUMNS.forEach((c, i) => {
      p.set(`columns[${i}][data]`, c);
      p.set(`columns[${i}][name]`, c);
      p.set(`columns[${i}][searchable]`, "true");
      p.set(`columns[${i}][orderable]`, c === "product_category.name" ? "false" : "true");
      p.set(`columns[${i}][search][value]`, "");
      p.set(`columns[${i}][search][regex]`, "false");
    });
    p.set("order[0][column]", String(COLUMNS.indexOf(input.order)));
    p.set("order[0][dir]", input.dir);
    const read = await ctx.reader.getJson(`https://${GREENBOOK_HOST}/?${p.toString()}`, {
      headers: { "X-Requested-With": "XMLHttpRequest", accept: "application/json" },
    });
    if (!read.ok) return err(read.error);
    const body = read.value as { recordsTotal?: unknown; data?: unknown } | null;
    if (body === null || typeof body !== "object" || typeof body.recordsTotal !== "number" || !Array.isArray(body.data)) {
      return err(makeError("upstream", "api.nafdac.fetchPage", ctx.stripId, "Greenbook answered without recordsTotal and data", { retryable: true }));
    }
    const rows = body.data.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object" && !Array.isArray(r));
    return ok({ total: body.recordsTotal, rows });
  },
});
