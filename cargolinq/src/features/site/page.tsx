import { ButtonLink } from "../../shared/ui/Button/Button.tsx";
import { PageTitle } from "../../shared/ui/PageTitle/PageTitle.tsx";
import { ServiceCards } from "../../shared/ui/ServiceCards/ServiceCards.tsx";
import styles from "./site.module.css";

// Two pages in one file, because a route stub may import only this file (rule R42). Each stub re-exports one of them.
// Both show product text only. No strip runs and no company data is shown.

/** `/services`: what CargoLinQ offers, on the website and through the API. */
export function ServicesPage() {
  return (
    <main className="page">
      <PageTitle title="Services" lead="Find a carrier for your cargo, list your own company, or build on the directory through the API." />
      <ServiceCards headingLevel={2} />
    </main>
  );
}

type Route = { method: "GET" | "POST"; path: string; does: string; keyNeeded: boolean };

/** The public API routes. Product text: the routes exist in `src/app/api/v1`. */
const ROUTES: readonly Route[] = [
  { method: "GET", path: "/api/v1/search", does: "Find companies by name, cargo, vehicle, minimum capacity (minKg) and region. Pages with cursor and limit.", keyNeeded: false },
  { method: "POST", path: "/api/v1/search/ai", does: "Describe the cargo in your own words, as JSON { \"text\": \"...\" }. Returns the filters it read and the companies that fit.", keyNeeded: true },
  { method: "GET", path: "/api/v1/companies", does: "Every listed company, verified first. Pages with cursor and limit.", keyNeeded: false },
  { method: "GET", path: "/api/v1/companies/{id}", does: "One company: contact details, vehicles, services and prices.", keyNeeded: false },
  { method: "GET", path: "/api/v1/me", does: "The account and plan your key belongs to.", keyNeeded: true },
];

/** `/developers`: how to call the API. */
export function DevelopersPage() {
  return (
    <main className="page">
      <PageTitle title="Developers" lead="Send your API key with each request, in the Authorization header as a Bearer token, or in X-API-Key." />

      <section className={styles.band} aria-labelledby="first-call">
        <div className={styles.bandText}>
          <h2 id="first-call" className={styles.h2}>
            Your first call
          </h2>
          <p>Free to start. Paid plans raise your limits. Create, rotate and revoke keys yourself, and see your calls by endpoint each month.</p>
          <div className={styles.actions}>
            <ButtonLink href="/keys" variant="main">
              Get an API key
            </ButtonLink>
            <ButtonLink href="/pricing">See pricing</ButtonLink>
          </div>
        </div>
        <pre className={styles.code}>
          {`curl "/api/v1/search?cargo=food&region=Ashanti" \\\n  -H "Authorization: Bearer `}
          <span className={styles.key}>$CARGOLINQ_KEY</span>
          {`"`}
        </pre>
      </section>

      <section aria-labelledby="routes" className={styles.routes}>
        <h2 id="routes" className={styles.h2}>
          Routes
        </h2>
        <p className={styles.note}>Put your CargoLinQ address in front of each path. Every answer is JSON, and an error has the same shape on every route.</p>
        <ul className={styles.list}>
          {ROUTES.map((r) => (
            <li key={`${r.method} ${r.path}`} className={styles.route}>
              <div className={styles.routeHead}>
                <span className={styles.method}>{r.method}</span>
                <code className={styles.path}>{r.path}</code>
                <span className={r.keyNeeded ? styles.needsKey : styles.open}>{r.keyNeeded ? "API key or sign-in" : "No key needed"}</span>
              </div>
              <p>{r.does}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
