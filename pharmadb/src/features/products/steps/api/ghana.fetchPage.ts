import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { GHANA_HOST, GhanaFetchPageSchema, GhanaPageSchema } from "../../ghana-domain.ts";

// The columns of the register's own table, in its order (index 0 to 6), plus `registration_number` (index 7), which the
// scraper sorts by and searches. `name` is the table's own column name where it differs. DT_RowIndex and action are not
// searchable, as on the site; asking for them searchable gives a server error.
const COLUMNS = [
  { data: "DT_RowIndex", name: "DT_RowIndex", searchable: false },
  { data: "client_name", name: "tbl_client_details.client_name", searchable: true },
  { data: "product_name", name: "product_name", searchable: true },
  { data: "product_category", name: "product_category", searchable: true },
  { data: "expiry_date", name: "expiry_date", searchable: true },
  { data: "status", name: "tbl_products_details.status", searchable: true },
  { data: "action", name: "action", searchable: false },
  { data: "registration_number", name: "registration_number", searchable: true },
] as const;

const index = (data: string) => COLUMNS.findIndex((c) => c.data === data);

/**
 * Reads one page of the Ghana FDA register table. It sorts by `order`, then by `product_name`, so the order is the same
 * from one read to the next except for rows that share both (design section 5). `regNo` is a search on the number
 * (the recheck); `search` is a word for the letter search. It returns the rows as the register sent them.
 * The certificate check is skipped for this host only (requirement 3).
 */
export const fetchGhanaPage = defineStep({
  name: "api.ghana.fetchPage",
  class: "api",
  input: GhanaFetchPageSchema,
  output: GhanaPageSchema,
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
    COLUMNS.forEach((c, i) => {
      p.set(`columns[${i}][data]`, c.data);
      p.set(`columns[${i}][name]`, c.name);
      p.set(`columns[${i}][searchable]`, String(c.searchable));
      p.set(`columns[${i}][orderable]`, "true");
      p.set(`columns[${i}][search][value]`, c.data === "registration_number" ? input.regNo : "");
      p.set(`columns[${i}][search][regex]`, "false");
    });
    p.set("order[0][column]", String(index(input.order)));
    p.set("order[0][dir]", input.dir);
    p.set("order[1][column]", String(index("product_name")));
    p.set("order[1][dir]", "asc");
    const read = await ctx.reader.getJson(`https://${GHANA_HOST}/publicsearch?${p.toString()}`, {
      headers: { "X-Requested-With": "XMLHttpRequest", accept: "application/json" },
      allowInsecureTls: true,
    });
    if (!read.ok) return err(read.error);
    const body = read.value as { recordsTotal?: unknown; recordsFiltered?: unknown; data?: unknown } | null;
    if (body === null || typeof body !== "object" || typeof body.recordsTotal !== "number" || !Array.isArray(body.data)) {
      return err(makeError("upstream", "api.ghana.fetchPage", ctx.stripId, "Ghana FDA answered without recordsTotal and data", { retryable: true }));
    }
    const rows = body.data.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object" && !Array.isArray(r));
    return ok({ total: body.recordsTotal, filtered: typeof body.recordsFiltered === "number" ? body.recordsFiltered : body.recordsTotal, rows });
  },
});
