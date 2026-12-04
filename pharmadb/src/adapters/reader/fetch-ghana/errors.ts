// Same mapping as the fetch adapter: failures are turned into error Results where they happen, and anything that
// escapes is "unexpected".

import { createErrorMap } from "../../../lib/error-map.ts";

export const errorMap = createErrorMap([]);
