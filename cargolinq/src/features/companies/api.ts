// The two public endpoints of the companies feature. The route stubs in `src/app/api/v1/companies/` hand them to the
// pipeline (rate limits, error body, metering). Anyone may read the list and one company, with no sign-in.

import type { Endpoint } from "../../lib/http.ts";
import type { CardPage, CompanyView } from "./domain.ts";
import { getCompany } from "./strips/companies.get.strip.ts";
import { listCompanies } from "./strips/companies.list.strip.ts";

const numberOrNull = (text: string | null): number | null => (text === null || text.trim() === "" ? null : Number(text));

/** `GET /api/v1/companies?cursor=&limit=`: one page of the list. A limit that is not a number is refused by the strip. */
export const listEndpoint: Endpoint<{ cursor: string | null; limit: number | null }, CardPage> = {
  name: "companies.list",
  auth: "none",
  input: (request) => {
    const params = new URL(request.url).searchParams;
    const cursor = params.get("cursor");
    return { cursor: cursor === null || cursor === "" ? null : cursor, limit: numberOrNull(params.get("limit")) };
  },
  strip: listCompanies,
};

/** `GET /api/v1/companies/:id`: one company. The id is the last part of the path. */
export const getEndpoint: Endpoint<{ id: string }, CompanyView> = {
  name: "companies.get",
  auth: "none",
  input: (request) => {
    const last = new URL(request.url).pathname.split("/").filter((part) => part !== "").pop() ?? "";
    try {
      return { id: decodeURIComponent(last) };
    } catch {
      return { id: last };
    }
  },
  strip: getCompany,
};
