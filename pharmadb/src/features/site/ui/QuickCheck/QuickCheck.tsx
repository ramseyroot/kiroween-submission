import { CountryPicker } from "../../../../shared/ui/CountryPicker/CountryPicker.tsx";

/**
 * The small check box beside the Landing hero: country chips, one field and Check. A plain GET form to /check, so
 * it works without JavaScript and needs nothing from the products feature.
 */
export function QuickCheck() {
  return (
    <form method="get" action="/check" role="search" className="panel stack" aria-labelledby="quick-heading">
      <h2 id="quick-heading" className="label" style={{ letterSpacing: "0.06em" }}>
        Quick check
      </h2>
      <CountryPicker variant="chips" name="country" defaultValue="NG" legend="Register" showLegend />
      <div className="stack-sm">
        <label htmlFor="quick-q" className="field-label">
          Name, brand, ingredient or registration number
        </label>
        <div className="searchbar">
          <input id="quick-q" name="q" type="search" className="field" maxLength={100} required autoComplete="off" enterKeyHint="search" placeholder="For example panadol or A4-1001" />
          <button type="submit" className="btn btn-primary">
            Check
          </button>
        </div>
      </div>
      <p className="small muted">No account needed. You see what the register lists, linked to its source.</p>
    </form>
  );
}
