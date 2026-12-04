import { redirect } from "next/navigation.js";
import { COUNTRIES } from "../../shared/countries.ts";
import { FlagSwatch } from "../../shared/ui/CountryPicker/CountryPicker.tsx";
import { SOURCE_ERRORS_NOTE } from "../../shared/ui/shell-view.ts";
import { Landing } from "./ui/Landing/Landing.tsx";
import { ServicesList } from "./ui/ServicesList/ServicesList.tsx";
import { legacyCheckUrl } from "./ui/site-view.ts";
import { siteUrl } from "../../app/site.ts";

// The site's own pages, in one file because a route stub may import only this file (rule R42).

type SearchParams = Record<string, string | string[] | undefined>;

/** The site's search box for search engines. The template address must be absolute. */
const jsonLd = (origin: string) =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PharmaDB",
    description: "Official health registers you can check and build on: the NAFDAC Greenbook (Nigeria) and the Ghana FDA register.",
    url: origin,
    potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${origin}/check?q={search_term_string}` }, "query-input": "required name=search_term_string" },
  }).replace(/</g, "\\u003c");

/** The home page. An old shared link (`/?country=..&q=..`) goes to the same search on /check. */
export async function LandingPage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const target = legacyCheckUrl((await searchParams) ?? {});
  if (target) redirect(target);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteUrl()) }} />
      <Landing />
    </>
  );
}

export const servicesMetadata = {
  title: "API & services | PharmaDB",
  description: "PharmaDB services: the free product check, the public search API and the product lookup API, with what each takes, returns and costs.",
  alternates: { canonical: "/services" },
};

/** API & services: one numbered row per service, the registers covered, and a call to get a key. */
export function ServicesPage() {
  return (
    <div className="wrap">
      <section className="section stack" style={{ gap: 12, paddingBottom: 32 }}>
        <p className="label">API &amp; services</p>
        <h1>What you can use</h1>
        <p className="lead" style={{ maxWidth: 720 }}>
          A free check on the web, a free search API, and a lookup API with a key. More health APIs will join this list.
        </p>
      </section>
      <ServicesList />
      <section className="section stack" aria-labelledby="covered-heading">
        <h2 id="covered-heading">Registers covered</h2>
        <div className="table-box">
          <table className="data">
            <thead>
              <tr>
                <th>Country</th>
                <th>Register</th>
                <th>Site</th>
              </tr>
            </thead>
            <tbody>
              {COUNTRIES.map((c) => (
                <tr key={c.code}>
                  <td>
                    <span className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                      <FlagSwatch country={c} small />
                      {c.name}
                    </span>
                  </td>
                  <td>{c.register}</td>
                  <td>
                    <a className="mono small" href={c.site} target="_blank" rel="noopener noreferrer">
                      {c.siteLabel} ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">{SOURCE_ERRORS_NOTE}</p>
      </section>
      <section className="panel row" style={{ justifyContent: "space-between", gap: 16 }}>
        <div className="stack-sm">
          <h2 style={{ fontSize: 20 }}>Get an API key</h2>
          <p className="muted">Free plan: 60 requests a minute and 1,000 a month. No card needed.</p>
        </div>
        <a href="/signup" className="btn btn-primary">
          Get API key
        </a>
      </section>
    </div>
  );
}

/** The API docs: static content from docs-view.ts. */
export { DocsPage } from "./ui/DocsPage/DocsPage.tsx";
export { docsMetadata } from "./ui/docs-view.ts";
