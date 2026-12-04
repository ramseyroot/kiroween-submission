import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { ExpiredListSchema, ListExpiredSchema } from "../../domain.ts";

/**
 * The stored products whose `expiry_date` is before `today`, the longest unchecked first, at most `limit`
 * (requirement 2.3 b). The port has no range query, so it reads the copy 200 at a time and filters here.
 */
export const listExpiredProducts = defineStep({
  name: "db.nafdac.listExpired",
  class: "db",
  input: ListExpiredSchema,
  output: ExpiredListSchema,
  permissions: { reads: ["nafdac_products"], writes: [], storage: [] },
  errors: ["network", "validation", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const found: { id: string; nafdac: string; checked: string }[] = [];
    let cursor: string | undefined;
    do {
      const page = await ctx.database.read("nafdac_products").list({ limit: 200, ...(cursor === undefined ? {} : { cursor }) });
      if (!page.ok) return err(page.error);
      for (const r of page.value.items) {
        const expiry = typeof r.expiry_date === "string" ? r.expiry_date.slice(0, 10) : "";
        if (expiry !== "" && expiry < input.today && typeof r.nafdac === "string") {
          found.push({ id: r.id, nafdac: r.nafdac, checked: typeof r.checked_at === "string" ? r.checked_at : "" });
        }
      }
      cursor = page.value.nextCursor ?? undefined;
    } while (cursor !== undefined);
    found.sort((a, b) => (a.checked === b.checked ? a.id.localeCompare(b.id) : a.checked < b.checked ? -1 : 1));
    return ok({ items: found.slice(0, input.limit).map(({ id, nafdac }) => ({ id, nafdac })) });
  },
});
