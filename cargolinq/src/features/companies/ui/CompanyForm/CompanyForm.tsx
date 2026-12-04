"use client";

import { Field, control } from "../../../../shared/ui/Field/Field.tsx";
import { label } from "../../../../shared/ui/format.ts";
import { Icon, cargoIcon } from "../../../../shared/ui/Icon/Icon.tsx";
import { Notice } from "../../../../shared/ui/Notice/Notice.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { PublicResult } from "../../../../shared/ui/view-state.ts";
import { CARGO_TYPES, REGIONS, VEHICLE_TYPES } from "../../domain.ts";
import { MAX_SERVICE_ROWS, MAX_VEHICLE_ROWS, SERVICE_ROWS, VEHICLE_ROWS, rowsFor } from "../../form.ts";
import { EMPTY_VALUES } from "../../own.ts";
import type { RawProfile } from "../../domain.ts";
import styles from "./CompanyForm.module.css";

export type CompanyFormProps = {
  /** What the form starts with: the stored profile from `companies.mine`, or nothing for a new company. */
  values?: RawProfile;
  /** The last result of companies.save, if the form was submitted. */
  saved?: PublicResult<{ companyId: string; created: boolean }> | null;
  pending?: boolean;
  /** The form action. The shell passes a Server Action. A story passes a no-op. */
  action: (formData: FormData) => void | Promise<void>;
};

const optional = <span className={styles.optional}>(optional)</span>;

function Legend({ n, text }: { n: number; text: string }) {
  return (
    <legend className={styles.legend}>
      <span className={styles.step}>{n}</span>
      {text}
    </legend>
  );
}

/** "Ashanti, Bono +2", or a prompt when none is chosen. Read once from the stored values; the boxes carry the truth. */
const regionSummary = (regions: readonly string[]): string =>
  regions.length === 0 ? "none chosen" : regions.length <= 2 ? regions.join(", ") : `${regions.slice(0, 2).join(", ")} +${regions.length - 2}`;

/**
 * Receives Result-shaped props only. It does not import or call a strip.
 * The field names are the ones `companies/form.ts` reads; regions are checkboxes that share one name per service.
 */
export function CompanyForm({ values = EMPTY_VALUES, saved = null, pending = false, action }: CompanyFormProps) {
  const vehicleRows = rowsFor(values.vehicles.length, VEHICLE_ROWS, MAX_VEHICLE_ROWS);
  const serviceRows = rowsFor(values.services.length, SERVICE_ROWS, MAX_SERVICE_ROWS);
  return (
    <div className={styles.wrap}>
      <p className={styles.intro}>Shippers see this on your company page and in search. A new or changed company stays Pending until we check it.</p>
      {saved?.ok ? <Notice tone="success">{saved.value.created ? "Your company is saved. It is now pending a check." : "Your company is saved."}</Notice> : null}
      {saved && !saved.ok ? <Toast display={saved.display} /> : null}

      <form action={action} className={styles.form}>
        <input type="hidden" name="vehicleRows" value={vehicleRows} />
        <input type="hidden" name="serviceRows" value={serviceRows} />

        <div className={styles.pair}>
          <fieldset className={styles.box} disabled={pending}>
            <Legend n={1} text="Company" />
            <Field label="Company name" help="Up to 80 characters.">
              <input name="name" className={control} required maxLength={80} defaultValue={values.name} autoComplete="organization" />
            </Field>
            <div className={styles.two}>
              <Field label="City">
                <input name="city" className={control} required maxLength={60} defaultValue={values.city} />
              </Field>
              <Field label="Region">
                <select name="region" className={control} required defaultValue={values.region}>
                  <option value="" disabled>
                    Choose a region
                  </option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={<>Address {optional}</>}>
              <input name="address" className={control} maxLength={200} defaultValue={values.address} autoComplete="street-address" />
            </Field>
          </fieldset>

          <fieldset className={styles.box} disabled={pending}>
            <Legend n={2} text="Contact" />
            <Field label="Phone numbers" help="1 to 5 numbers, one per line or separated by commas. Digits, spaces, + and - only.">
              <textarea name="phones" className={control} required rows={3} inputMode="tel" defaultValue={values.phones} />
            </Field>
            <Field label={<>Email {optional}</>}>
              <input name="email" type="email" className={control} maxLength={120} defaultValue={values.email} autoComplete="email" />
            </Field>
          </fieldset>
        </div>

        <fieldset className={styles.box} disabled={pending}>
          <Legend n={3} text="Vehicles" />
          <p className={styles.note}>Up to 20 vehicles. A row with no type is skipped.</p>
          {Array.from({ length: vehicleRows }, (_, i) => {
            const v = values.vehicles[i];
            return (
              <div key={`v${i}`} className={styles.vehicle} role="group" aria-label={`Vehicle ${i + 1}`}>
                <Field label={`Vehicle ${i + 1} · type`}>
                  <select name={`vehicleType${i}`} className={control} defaultValue={v?.type ?? ""}>
                    <option value="">None</option>
                    {VEHICLE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {label(t)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Capacity (kg)">
                  <input name={`vehicleCapacity${i}`} className={control} inputMode="numeric" defaultValue={v?.capacityKg ?? ""} />
                </Field>
                <Field label={<>Volume (m³) {optional}</>}>
                  <input name={`vehicleVolume${i}`} className={control} inputMode="decimal" defaultValue={v?.volumeM3 ?? ""} />
                </Field>
                <label className={styles.check}>
                  <input type="checkbox" name={`vehicleCold${i}`} defaultChecked={v?.refrigerated ?? false} />
                  Refrigerated
                </label>
              </div>
            );
          })}
        </fieldset>

        <fieldset className={styles.box} disabled={pending}>
          <Legend n={4} text="Services and prices" />
          <p className={styles.note}>Up to 10 services. An empty row is skipped.</p>
          {Array.from({ length: serviceRows }, (_, i) => {
            const svc = values.services[i];
            const regions = svc?.regions ?? [];
            return (
              <div key={`s${i}`} className={styles.service} role="group" aria-label={`Service ${i + 1}`}>
                <span className={styles.serviceTitle}>Service {i + 1}</span>
                <div role="group" aria-label={`Cargo types for service ${i + 1}`} className={styles.group}>
                  <span className={styles.groupLabel}>Cargo types</span>
                  <div className={styles.chips}>
                    {CARGO_TYPES.map((t) => (
                      <label key={t} className={styles.chip}>
                        <input type="checkbox" name={`serviceCargo${i}`} value={t} defaultChecked={svc?.cargoTypes.includes(t) ?? false} />
                        <Icon name={cargoIcon(t)} size={18} />
                        {label(t)}
                      </label>
                    ))}
                  </div>
                </div>
                <details className={styles.regions}>
                  <summary className={styles.regionsSummary}>
                    <span>Regions served · {regionSummary(regions)}</span>
                    <Icon name="chevron" size={18} />
                  </summary>
                  <div className={styles.regionGrid} role="group" aria-label={`Regions served by service ${i + 1}`}>
                    {REGIONS.map((r) => (
                      <label key={r} className={styles.region}>
                        <input type="checkbox" name={`serviceRegions${i}`} value={r} defaultChecked={regions.includes(r)} />
                        {r}
                      </label>
                    ))}
                  </div>
                </details>
                <Field label={<>Price {optional}</>} help="In your own words, up to 300 characters. Shippers see it as you write it.">
                  <textarea name={`servicePrice${i}`} className={control} maxLength={300} rows={2} defaultValue={svc?.priceRule ?? ""} placeholder="e.g. From GHS … per trip inside Ashanti" />
                </Field>
              </div>
            );
          })}
        </fieldset>

        <div className={styles.saveBar}>
          <button type="submit" className={styles.save} disabled={pending}>
            {pending ? "Saving..." : "Save company"}
          </button>
          <span className={styles.saveNote}>Saving replaces what is on file. Changes go live after our check.</span>
        </div>
      </form>
    </div>
  );
}
