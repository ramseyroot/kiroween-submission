// Route stub: the route lives in its feature. Delete this file when the feature is removed.
import { aiEndpoint } from "../../../../../features/search/index.ts";
import { handleApi } from "../../../../api.ts";

export const POST = (request: Request) => handleApi(request, aiEndpoint);
