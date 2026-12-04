import { z } from "zod";
import { defineStep } from "../../../../lib/step.ts";
import { CompanySchema, CompanyViewSchema, ServiceSchema, TAGS, VehicleSchema } from "../../domain.ts";

/**
 * Builds the public view of one company. A company that is not on the platform shows its contact details and its
 * source only: no vehicles, no services, no price rule.
 */
export const presentCompany = defineStep({
  name: "pure.companies.present",
  class: "pure",
  input: z.object({ company: CompanySchema, vehicles: z.array(VehicleSchema), services: z.array(ServiceSchema) }),
  output: CompanyViewSchema,
  permissions: { reads: [], writes: [], storage: [] },
  errors: [],
  run: (input) => {
    const { company } = input;
    const listed = company.status !== "no_account";
    const source =
      !listed && company.sourceUrl !== null && company.sourceName !== null && company.fetchedAt !== null
        ? { url: company.sourceUrl, name: company.sourceName, fetchedAt: company.fetchedAt }
        : null;
    return {
      id: company.id,
      name: company.name,
      tag: TAGS[company.status],
      phones: company.phones,
      email: company.email,
      address: company.address,
      city: company.city,
      region: company.region,
      vehicles: listed ? input.vehicles.filter((v) => v.companyId === company.id).map(({ companyId: _c, ...rest }) => rest) : [],
      services: listed ? input.services.filter((s) => s.companyId === company.id).map(({ companyId: _c, ...rest }) => rest) : [],
      source,
    };
  },
});
