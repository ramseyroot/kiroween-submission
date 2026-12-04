import { COUNTRIES } from "../../../../shared/countries.ts";
import { FlagSwatch } from "../../../../shared/ui/CountryPicker/CountryPicker.tsx";
import { SOURCE_ERRORS_NOTE } from "../../../../shared/ui/shell-view.ts";
import { QuickCheck } from "../QuickCheck/QuickCheck.tsx";
import { ServicesGrid } from "../ServicesList/ServicesList.tsx";
import { CURL_EXAMPLE, fmt, JSON_EXAMPLE, PLAN_PREVIEW, PRINCIPLES } from "../site-view.ts";

/** The home page: PharmaDB as a platform for health register data, with a quick check beside the hero. */
export function Landing() {
  return (
    <div className="wrap">
      <section className="section" aria-labelledby="hero-heading">
        <div className="split" style={{ alignItems: "center", gap: 40 }}>
          <div className="stack" style={{ gap: 20 }}>
            <p className="label">Health register data · Nigeria and Ghana</p>
            <h1 id="hero-heading" style={{ fontSize: "clamp(32px, 5vw, 48px)", lineHeight: 1.1, letterSpacing: "-0.025em" }}>
              Official health registers you can check and build on.
            </h1>
            <p className="lead">Check a medicine, food or cosmetic against the NAFDAC Greenbook or the Ghana FDA register, or build on the same data with our APIs.</p>
            <div className="row">
              <a href="/check" className="btn btn-primary">
                Check a product
              </a>
              <a href="/services" className="btn">
                Explore the APIs
              </a>
            </div>
          </div>
          <QuickCheck />
        </div>
      </section>

      <section className="section" aria-labelledby="services-heading">
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
            <h2 id="services-heading">API &amp; services</h2>
            <a href="/services">All services</a>
          </div>
          <ServicesGrid />
        </div>
      </section>

      <section className="section" aria-labelledby="data-heading">
        <div className="split">
          <div className="stack">
            <h2 id="data-heading">Where the data comes from</h2>
            <p className="muted">PharmaDB reads each register from the regulator&apos;s own website. {SOURCE_ERRORS_NOTE}</p>
            <ul className="stack-sm" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {COUNTRIES.map((c) => (
                <li key={c.code} className="panel row" style={{ gap: 14 }}>
                  <FlagSwatch country={c} />
                  <span style={{ display: "grid", flex: 1, minWidth: 0 }}>
                    <strong style={{ fontWeight: 600 }}>{c.register}</strong>
                    <span className="small muted">
                      {c.name} · {c.regulator}
                    </span>
                  </span>
                  <a className="mono small" href={c.site} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", overflowWrap: "anywhere" }}>
                    {c.siteLabel} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <ol className="stack" style={{ listStyle: "none", margin: 0, padding: 0, alignSelf: "end" }}>
            {PRINCIPLES.map((p, i) => (
              <li key={p.title} className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap", gap: 12, borderTop: "1px solid var(--rule)", paddingTop: 14 }}>
                <span className="stepnum" aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <strong style={{ fontWeight: 600 }}>{p.title}.</strong> <span className="muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="dev-heading">
        <div className="split">
          <div className="stack">
            <p className="label">For developers</p>
            <h2 id="dev-heading">One key for every PharmaDB API</h2>
            <p className="muted">Create a key, send it as a bearer token, and watch your usage. A registration number we do not hold is a normal answer, not an error, and counts as one request.</p>
            <div className="row">
              <a href="/signup" className="btn btn-primary">
                Get API key
              </a>
              <a href="/docs" className="btn">
                Read the docs
              </a>
            </div>
          </div>
          <div className="stack-sm" style={{ minWidth: 0 }}>
            <p className="label">Request</p>
            <pre className="code">{CURL_EXAMPLE}</pre>
            <p className="label">Answer</p>
            <pre className="code">{JSON_EXAMPLE}</pre>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="pricing-heading">
        <div className="stack">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
            <h2 id="pricing-heading">Pricing</h2>
            <a href="/pricing">See pricing</a>
          </div>
          <div className="cards">
            {PLAN_PREVIEW.map((p) => (
              <div key={p.name} className="panel stack-sm">
                <h3>{p.name}</h3>
                <p className="num">
                  <strong style={{ fontSize: 22 }}>{fmt(p.perMinute)}</strong>
                  <span className="muted">/min</span>
                </p>
                <p className="num muted">{fmt(p.perMonth)} requests a month</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
