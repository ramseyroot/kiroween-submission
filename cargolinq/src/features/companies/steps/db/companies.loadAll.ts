import { err, ok } from "../../../../lib/result.ts";
import { defineStep } from "../../../../lib/step.ts";
import { ListRequestSchema, LoadedListSchema, readCompany, readService, readVehicle } from "../../domain.ts";
import { readAllRecords } from "../../load.ts";

/**
 * Reads every company, vehicle and service, up to 1000 of each. The request (cursor and page size) is passed on
 * with the data, because the next step cuts the page.
 */
export const loadAllCompanies = defineStep({
  name: "db.companies.loadAll",
  class: "db",
  input: ListRequestSchema,
  output: LoadedListSchema,
  permissions: { reads: ["companies", "vehicles", "services"], writes: [], storage: [] },
  errors: ["network", "unexpected"],
  uses: ["database"],
  run: async (input, ctx) => {
    const companies = await readAllRecords(ctx.database.read("companies"));
    if (!companies.ok) return err(companies.error);
    const vehicles = await readAllRecords(ctx.database.read("vehicles"));
    if (!vehicles.ok) return err(vehicles.error);
    const services = await readAllRecords(ctx.database.read("services"));
    if (!services.ok) return err(services.error);
    return ok({
      companies: companies.value.map(readCompany),
      vehicles: vehicles.value.map(readVehicle),
      services: services.value.map(readService),
      cursor: input.cursor,
      limit: input.limit,
    });
  },
});
