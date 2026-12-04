import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { GhanaExpiredListSchema, GhanaListExpiredSchema, realDate, statusOfGhana } from "../../ghana-domain.ts";

/**
 * The stored products that are past their expiry date, or whose status says expired, the longest unchecked first, at
 * most `limit` (requirement 2.3). The port has no range query, so it reads the copy 200 at a time and filters here.
 * An expiry date that is not a real date does not count as past.
 */
export const listExpiredGhanaProducts = defineStep({
  name: "db.ghana.listExpired",
  class: "db",
  input: GhanaListExpiredSchema,
  output: GhanaExpiredListSchema,
  permissions: { reads: ["ghana_products"], writes: [], storage: [] },
  errors: ["network", "validation", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found: { id: string; regNo: string; checked: string }[] = [];
    let cursor: string | undefined;
    do {
      const page = await ctx.database.read("ghana_products").list({ limit: 200, ...(cursor === undefined ? {} : { cursor }) });
      if (!page.ok) return err(page.error);
      for (const r of page.value.items) {
        if (typeof r.registration_number !== "string") continue;
        const expiry = realDate(typeof r.expiry_date === "string" ? r.expiry_date : null);
        const past = (expiry !== null && expiry < input.today) || statusOfGhana(typeof r.status === "string" ? r.status : null) === "expired";
        if (past) found.push({ id: r.id, regNo: r.registration_number, checked: typeof r.checked_at === "string" ? r.checked_at : "" });
      }
      cursor = page.value.nextCursor ?? undefined;
    } while (cursor !== undefined);
    found.sort((a, b) => (a.checked === b.checked ? a.id.localeCompare(b.id) : a.checked < b.checked ? -1 : 1));
    return ok({ items: found.slice(0, input.limit).map(({ id, regNo }) => ({ id, regNo })) });
  },
});
