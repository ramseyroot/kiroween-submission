"use client";

import type { Display } from "../../../lib/strip.ts";
import { displayText } from "../view-state.ts";

/** Shows a strip failure to the user. Receives the strip's `display`, never an error object. Colours come from the theme. */
export function Toast({ display, id }: { display: Display; id?: string }) {
  return (
    <div id={id} role="alert" data-kind={display.type} className="alert" style={{ maxWidth: 480, overflowWrap: "anywhere" }}>
      {displayText(display)}
    </div>
  );
}
