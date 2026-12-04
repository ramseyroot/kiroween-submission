import { StatusBadge, Tag } from "../../../../shared/ui/StatusBadge/StatusBadge.tsx";
import { badgeShape, categoryLabel, countryInfo, factsOf, matchLabel, readTime, statusLabel, subtitleOf } from "../check-view.ts";
import type { Hit } from "../check-view.ts";

/**
 * One register entry, as the API returned it: category and status, name, common name or ingredients, the facts the
 * register lists, and a source strip with the register link, when it was read and why it matched. It decides nothing.
 */
export function ResultCard({ hit, headingLevel = 3 }: { hit: Hit; headingLevel?: 2 | 3 }) {
  const facts = factsOf(hit);
  const sub = subtitleOf(hit);
  const read = readTime(hit.fetchedAt);
  const match = matchLabel(hit.matchedOn);
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="result" aria-label={hit.name}>
      <div className="result-body">
        <div className="row" style={{ gap: 12 }}>
          <Tag>{categoryLabel(hit.category)}</Tag>
          <StatusBadge shape={badgeShape(hit.status)}>{statusLabel(hit.status)}</StatusBadge>
        </div>
        <div className="stack-sm" style={{ gap: 2 }}>
          <H style={{ fontSize: 19, lineHeight: "26px" }}>{hit.name}</H>
          {sub ? <p className="muted">{sub}</p> : null}
        </div>
        {facts.length > 0 ? (
          <dl className="facts">
            {facts.map((f) => (
              <div key={f.label} style={{ display: "contents" }}>
                <dt>{f.label}</dt>
                <dd className={f.mono ? "mono" : undefined}>{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <div className="result-strip">
        <a href={hit.sourceUrl} target="_blank" rel="noopener noreferrer">
          {countryInfo(hit.country).register} ↗<span className="sr"> (opens the register page in a new tab)</span>
        </a>
        {read ? <span className="mono">{read}</span> : null}
        {match ? <span>Matched on {match}</span> : null}
      </div>
    </article>
  );
}
