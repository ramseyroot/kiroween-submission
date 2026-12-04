// Failures are turned into error Results inside the adapter, with their kind chosen where they happen (an HTTP
// status, a bad URL, a host that is not allowed). Anything that escapes is "unexpected".

import { createErrorMap } from "../../../lib/error-map.ts";

export const errorMap = createErrorMap([]);
