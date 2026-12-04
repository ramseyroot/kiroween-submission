import { SERVICES } from "../site-view.ts";
import type { Service } from "../site-view.ts";

function LiveTag() {
  return <span className="badge badge-outline" style={{ fontFamily: "var(--mono)", fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase" }}>Live</span>;
}

/** The Landing grid: one card per service. */
export function ServicesGrid({ services = SERVICES }: { services?: readonly Service[] }) {
  return (
    <div className="cards">
      {services.map((s) => (
        <a key={s.id} href={s.cta.href} className="panel stack-sm" style={{ textDecoration: "none", color: "var(--ink)" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h3>{s.short}</h3>
            {s.live ? <LiveTag /> : null}
          </div>
          <p className="muted">{s.description}</p>
          <p className="chipcode" style={{ justifySelf: "start" }}>{s.endpoint ?? "pharmadb.africa/check"}</p>
          <p className="small muted">
            {s.access} · {s.limit}
          </p>
        </a>
      ))}
    </div>
  );
}

/** API & services: one numbered row per service, with what you give, what you get, access and limit. */
export function ServicesList({ services = SERVICES }: { services?: readonly Service[] }) {
  return (
    <ol className="stack" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {services.map((s, i) => (
        <li key={s.id} className="panel" style={{ display: "grid", gap: 16 }}>
          <div className="row" style={{ gap: 12, alignItems: "baseline" }}>
            <span className="label num">{String(i + 1).padStart(2, "0")}</span>
            <h2 style={{ fontSize: 20 }} id={`service-${s.id}`}>
              {s.name}
            </h2>
            {s.live ? <LiveTag /> : null}
          </div>
          <p className="muted">{s.description}</p>
          <p>
            <span className="label">Endpoint </span>
            <span className="chipcode">{s.endpoint ?? "None: a page on the web"}</span>
          </p>
          <dl className="facts">
            <dt>You give</dt>
            <dd>{s.gives}</dd>
            <dt>You get</dt>
            <dd>{s.gets}</dd>
            <dt>Access</dt>
            <dd>{s.access}</dd>
            <dt>Limit</dt>
            <dd className="num">{s.limit}</dd>
          </dl>
          <div>
            <a href={s.cta.href} className="btn" aria-describedby={`service-${s.id}`}>
              {s.cta.label}
            </a>
          </div>
        </li>
      ))}
    </ol>
  );
}
