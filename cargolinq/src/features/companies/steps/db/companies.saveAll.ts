import { z } from "zod";
import { err, makeError, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import type { BatchOp } from "../../../../ports/database.ts";
import { CheckedSaveSchema, CompanySchema, packList } from "../../domain.ts";

/**
 * Writes a company with its vehicles and services in one batch, so a failed save leaves nothing half-written.
 * A first save creates the company as `pending`. A later save changes only the profile fields: the status is never
 * touched. The vehicles and services are replaced by the ones in the form.
 */
export const saveCompanyAll = defineStep({
  name: "db.companies.saveAll",
  class: "db",
  input: CheckedSaveSchema.extend({ existing: CompanySchema.nullable() }),
  output: z.object({ companyId: z.string(), created: z.boolean() }),
  permissions: { reads: ["vehicles", "services"], writes: ["companies", "vehicles", "services"], storage: [] },
  errors: ["conflict", "validation", "network", "unexpected"],
  uses: ["database", "ids"],
  run: async (input, ctx) => {
    const { profile, existing } = input;
    const companyId = existing?.id ?? ctx.ids.next();
    const fields = {
      name: profile.name,
      nameKey: profile.name,
      phones: packList(profile.phones),
      email: profile.email,
      address: profile.address,
      city: profile.city,
      region: profile.region,
    };

    const ops: BatchOp[] = [];
    if (existing === null) {
      ops.push({ op: "create", collection: "companies", record: { id: companyId, ...fields, status: "pending", accountId: input.accountId } });
    } else {
      ops.push({ op: "update", collection: "companies", id: companyId, patch: fields });
      const oldVehicles = await ctx.database.read("vehicles").findBy("companyId", companyId);
      if (!oldVehicles.ok) return err(oldVehicles.error);
      const oldServices = await ctx.database.read("services").findBy("companyId", companyId);
      if (!oldServices.ok) return err(oldServices.error);
      for (const v of oldVehicles.value) ops.push({ op: "delete", collection: "vehicles", id: v.id });
      for (const s of oldServices.value) ops.push({ op: "delete", collection: "services", id: s.id });
    }
    for (const v of profile.vehicles) {
      ops.push({ op: "create", collection: "vehicles", record: { id: ctx.ids.next(), companyId, type: v.type, capacityKg: v.capacityKg, volumeM3: v.volumeM3, refrigerated: v.refrigerated } });
    }
    for (const s of profile.services) {
      ops.push({ op: "create", collection: "services", record: { id: ctx.ids.next(), companyId, cargoTypes: packList(s.cargoTypes), regions: packList(s.regions), priceRule: s.priceRule } });
    }

    const written = await ctx.database.batch(ops);
    if (!written.ok) {
      if (written.error.kind === "conflict") {
        return err(
          makeError("conflict", "db.companies.saveAll", ctx.stripId, written.error.message, {
            audience: "user",
            userMessage: "A company with that name is already listed. Please choose another name.",
            cause: written.error,
          }),
        );
      }
      return err(written.error);
    }
    return ok({ companyId, created: existing === null });
  },
});
