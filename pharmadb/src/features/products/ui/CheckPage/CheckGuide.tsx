import { SOURCE_ERRORS_NOTE } from "../../../../shared/ui/shell-view.ts";
import { FlagSwatch } from "../../../../shared/ui/CountryPicker/CountryPicker.tsx";
import { COUNTRIES, MISS_TEXT } from "../check-view.ts";
import type { Hit } from "../check-view.ts";
import { ResultCard } from "./ResultCard.tsx";

/** The example on "Reading a result". It is marked as an example and names no real company. */
export const EXAMPLE_HIT: Hit = {
  id: "example",
  country: "NG",
  regNo: "A4-1001",
  name: "Paracetamol 500mg Tablets",
  category: "drug",
  synonym: "Paracetamol",
  form: "Tablet",
  strength: "500mg",
  applicant: "Example Pharma Ltd",
  approvedOn: "2023-01-15",
  expiresOn: "2028-01-14",
  status: "active",
  source: "nafdac",
  sourceUrl: "https://greenbook.nafdac.gov.ng/",
  fetchedAt: "2026-12-03T14:10:00Z",
  tlsVerified: true,
  matchedOn: "regNo",
};

const NOTES: readonly [string, string][] = [
  ["Category and status", "As the register lists them. The status badge tells Active, Expired, Withdrawn and Status unknown apart by shape."],
  ["Name", "The product name, with the common name or ingredients under it."],
  ["Facts", "Only what the register has: registration number, company, form, strength, approval and expiry dates."],
  ["Source", "A link to the register page the entry came from, when we read it, and why it matched your search."],
];

/** The part of Check below the search: the registers we read, how to read a result, and why a miss is not a verdict. */
export function CheckGuide() {
  return (
    <>
      <section className="section" aria-labelledby="registers-heading">
        <div className="stack">
          <h2 id="registers-heading">Registers we read</h2>
          <div className="cards">
            {COUNTRIES.map((c) => (
              <div key={c.code} className="panel stack-sm">
                <div className="row" style={{ gap: 12 }}>
                  <FlagSwatch country={c} />
                  <strong>{c.name}</strong>
                </div>
                <p>{c.register}</p>
                <a className="mono small" href={c.site} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}>
                  {c.siteLabel} ↗
                </a>
              </div>
            ))}
          </div>
          <p className="note">{SOURCE_ERRORS_NOTE}</p>
        </div>
      </section>

      <section className="section" aria-labelledby="reading-heading">
        <div className="split">
          <div className="stack">
            <h2 id="reading-heading">Reading a result</h2>
            <ol className="stack" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {NOTES.map(([title, text], i) => (
                <li key={title} className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap", gap: 12 }}>
                  <span className="stepnum" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span>
                    <strong style={{ fontWeight: 600 }}>{title}.</strong> <span className="muted">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="stack-sm">
            <p className="label">Example</p>
            <ResultCard hit={EXAMPLE_HIT} />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="verdict-heading">
        <div className="stack" style={{ maxWidth: 720 }}>
          <h2 id="verdict-heading">An empty result is not a verdict</h2>
          <p className="muted">When a search finds nothing, PharmaDB says exactly this, and nothing more:</p>
          <blockquote className="panel" style={{ margin: 0 }}>
            {MISS_TEXT}
          </blockquote>
        </div>
      </section>
    </>
  );
}
