import { control, tile } from "../../../../shared/ui/Field/Field.tsx";
import { Field } from "../../../../shared/ui/Field/Field.tsx";
import { formatNumber, label } from "../../../../shared/ui/format.ts";
import { Icon, cargoIcon } from "../../../../shared/ui/Icon/Icon.tsx";
import { CARGO_TYPES, MAX_NAME, REGIONS, VEHICLE_TYPES } from "../../domain.ts";
import styles from "./FilterForm.module.css";

export type FilterValues = { name: string | null; cargo: string | null; vehicle: string | null; minKg: string | null; region: string | null };

/** The chosen filters in one line, e.g. "Food · Truck · 2,000 kg+ · Ashanti". */
export function filterSummary(v: FilterValues): string {
  const kg = v.minKg !== null && /^\d+$/.test(v.minKg) ? `${formatNumber(Number(v.minKg))} kg+` : v.minKg;
  const parts = [v.name ? `Name: ${v.name}` : null, v.cargo ? label(v.cargo) : null, v.vehicle ? label(v.vehicle) : null, kg ? kg : null, v.region];
  const chosen = parts.filter((p): p is string => p !== null && p !== "");
  return chosen.length === 0 ? "Any company, cargo, vehicle and region" : chosen.join(" · ");
}

const hasFilters = (v: FilterValues) => [v.name, v.cargo, v.vehicle, v.minKg, v.region].some((x) => x !== null && x !== "");

function NameBox({ value }: { value: string | null }) {
  return (
    <Field label="Company name" look="caps">
      <input name="name" type="search" maxLength={MAX_NAME} autoComplete="off" defaultValue={value ?? ""} className={control} placeholder="e.g. Tyre Movers" />
    </Field>
  );
}

function CargoTiles({ value, big }: { value: string | null; big: boolean }) {
  const choices = ["", ...CARGO_TYPES];
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{big ? "What are you moving?" : "Cargo type"}</legend>
      <div className={big ? styles.bigTiles : styles.railTiles}>
        {choices.map((c) => (
          <label key={c || "any"} className={big ? styles.bigTile : tile}>
            <input type="radio" name="cargo" value={c} defaultChecked={(value ?? "") === c} />
            {c === "" ? big ? <Icon name="grid" size={28} /> : null : <Icon name={cargoIcon(c)} size={big ? 28 : 18} />}
            <span>{c === "" ? "Any" : label(c)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Selects({ values }: { values: FilterValues }) {
  return (
    <>
      <Field label="Vehicle" look="caps">
        <select name="vehicle" defaultValue={values.vehicle ?? ""} className={control}>
          <option value="">Any vehicle</option>
          {VEHICLE_TYPES.map((o) => (
            <option key={o} value={o}>
              {label(o)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="At least (kg)" look="caps">
        <input name="minKg" type="number" inputMode="numeric" min={1} max={1_000_000} step={1} defaultValue={values.minKg ?? ""} className={control} placeholder="e.g. 2000" />
      </Field>
      <Field label="Region" look="caps">
        <select name="region" defaultValue={values.region ?? ""} className={control}>
          <option value="">Any region</option>
          {REGIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

/**
 * The filters of a manual search. A plain form that sends the values in the address, so it works without scripts and
 * the result page can be shared. The values come from the address, so the filters an AI search chose show here.
 * `rail`: the search page's side panel, a `<details>` that folds on phones once filters are chosen.
 * `home`: the front page form, with large cargo tiles.
 */
export function FilterForm({ values, variant = "rail" }: { values: FilterValues; variant?: "rail" | "home" }) {
  if (variant === "home") {
    return (
      <form method="get" action="/search" className={styles.home} aria-label="Find carriers">
        <NameBox value={values.name} />
        <CargoTiles value={values.cargo} big />
        <div className={styles.homeFields}>
          <Selects values={values} />
        </div>
        <button type="submit" className={styles.find}>
          Find carriers →
        </button>
      </form>
    );
  }
  const chosen = hasFilters(values);
  return (
    <details className={styles.rail} open={!chosen}>
      <summary className={styles.summary}>
        <span className={styles.summaryText}>
          <span className={styles.summaryTitle}>Filters</span>
          <span className={styles.summaryLine}>{filterSummary(values)}</span>
        </span>
        <span className={styles.edit}>
          Edit
          <Icon name="chevron" size={18} />
        </span>
      </summary>
      <form method="get" action="/search" className={styles.form} aria-label="Filters">
        <NameBox value={values.name} />
        <CargoTiles value={values.cargo} big={false} />
        <Selects values={values} />
        <button type="submit" className={styles.update}>
          Update results
        </button>
        <a href="/search" className={styles.clear}>
          Clear all filters
        </a>
      </form>
    </details>
  );
}
