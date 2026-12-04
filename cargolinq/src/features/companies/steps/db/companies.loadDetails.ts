import { z } from "zod";
import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { CompanySchema, ServiceSchema, VehicleSchema, readService, readVehicle } from "../../domain.ts";

/** Reads the vehicles and the services of one company, and passes the company on. */
export const loadCompanyDetails = defineStep({
  name: "db.companies.loadDetails",
  class: "db",
  input: z.object({ company: CompanySchema }),
  output: z.object({ company: CompanySchema, vehicles: z.array(VehicleSchema), services: z.array(ServiceSchema) }),
  permissions: { reads: ["vehicles", "services"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const vehicles = await ctx.database.read("vehicles").findBy("companyId", input.company.id);
    if (!vehicles.ok) return err(vehicles.error);
    const services = await ctx.database.read("services").findBy("companyId", input.company.id);
    if (!services.ok) return err(services.error);
    return ok({ company: input.company, vehicles: vehicles.value.map(readVehicle), services: services.value.map(readService) });
  },
});
