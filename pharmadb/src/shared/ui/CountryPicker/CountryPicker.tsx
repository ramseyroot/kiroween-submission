"use client";

import { COUNTRIES } from "../../countries.ts";
import type { CountryCode, CountryInfo } from "../../countries.ts";

/** The flag swatch: the one place flag colours appear (design brief, section 3). */
export function FlagSwatch({ country, small = false }: { country: CountryInfo; small?: boolean }) {
  return (
    <span className={`flag${country.flag.direction === "horizontal" ? " h" : ""}${small ? " sm" : ""}`} aria-hidden="true">
      {country.flag.bands.map((c, i) => (
        <span key={i} style={{ background: c }} />
      ))}
    </span>
  );
}

export type CountryPickerProps = {
  /** The chosen country. Leave out with `defaultValue` for a plain form that works without JavaScript. */
  value?: CountryCode;
  defaultValue?: CountryCode;
  onChange?: (code: CountryCode) => void;
  /** Tiles on Check, chips in the Results top bar and the quick check. */
  variant?: "tiles" | "chips";
  /** The form field name. */
  name?: string;
  legend?: string;
  /** Show the legend, or keep it for screen readers only. */
  showLegend?: boolean;
};

/**
 * Choose a register: one radio per country, drawn as tiles or chips. Tiles wrap, so a third country is one more
 * tile. The chosen one gets a 2 px ink border (from the checked radio, so it also works without JavaScript).
 */
export function CountryPicker({ value, defaultValue, onChange, variant = "tiles", name = "country", legend = "Choose a register", showLegend = false }: CountryPickerProps) {
  const controlled = value !== undefined;
  return (
    <fieldset className={variant === "tiles" ? "tiles" : "row"} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <legend className={showLegend ? "label" : "sr"} style={showLegend ? { marginBottom: 8, padding: 0 } : undefined}>
        {legend}
      </legend>
      {COUNTRIES.map((c) => {
        const input = (
          <input
            type="radio"
            name={name}
            value={c.code}
            {...(controlled ? { checked: value === c.code, onChange: () => onChange?.(c.code) } : { defaultChecked: (defaultValue ?? COUNTRIES[0]!.code) === c.code })}
          />
        );
        return variant === "tiles" ? (
          <label key={c.code} className="tile">
            {input}
            <FlagSwatch country={c} />
            <span style={{ display: "grid" }}>
              <strong style={{ fontWeight: 600 }}>{c.name}</strong>
              <span className="small muted">{c.register}</span>
            </span>
          </label>
        ) : (
          <label key={c.code} className="chip">
            {input}
            <FlagSwatch country={c} small />
            {c.name}
          </label>
        );
      })}
    </fieldset>
  );
}
