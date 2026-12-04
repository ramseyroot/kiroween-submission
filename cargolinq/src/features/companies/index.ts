// The public surface of the companies feature. Code outside the feature imports from here, and only from here.
// The pages and the Server Actions are not exported: route stubs import the page files directly.

export { companiesFeature } from "./feature.ts";
export type { Card, CardPage, CompanyView } from "./domain.ts";
export { getCompany } from "./strips/companies.get.strip.ts";
export { listCompanies } from "./strips/companies.list.strip.ts";
export { saveCompany } from "./strips/companies.save.strip.ts";
export { getEndpoint, listEndpoint } from "./api.ts";
