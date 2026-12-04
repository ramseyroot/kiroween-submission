import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { readService, readVehicle } from "../../domain.ts";
import { OwnCompanySchema, OwnDetailsSchema } from "../../own.ts";

/** Reads the vehicles and services of the own company. With no company it reads nothing and returns empty lists. */
export const loadOwnDetails = defineStep({
  name: "db.companies.loadOwnDetails",
  class: "db",
  input: OwnCompanySchema,
  output: OwnDetailsSchema,
  permissions: { reads: ["vehicles", "services"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    if (input.company === null) return ok({ company: null, vehicles: [], services: [] });
    const vehicles = await ctx.database.read("vehicles").findBy("companyId", input.company.id);
    if (!vehicles.ok) return err(vehicles.error);
    const services = await ctx.database.read("services").findBy("companyId", input.company.id);
    if (!services.ok) return err(services.error);
    return ok({ company: input.company, vehicles: vehicles.value.map(readVehicle), services: services.value.map(readService) });
  },
});
