// Provider failures get their kind where they happen, from the HTTP status (`kindForStatus` in index.ts, the table in
// llm-port design 5). Anything that escapes is "unexpected".

import { createErrorMap } from "../../../lib/error-map.ts";

export const errorMap = createErrorMap([]);
