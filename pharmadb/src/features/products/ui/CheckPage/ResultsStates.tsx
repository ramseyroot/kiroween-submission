"use client";

import { useEffect, useState } from "react";
import { COUNTRIES, countryInfo, MISS_TEXT, otherCountry, pageUrl, retryState, SEARCH_TIPS } from "../check-view.ts";

/** A search with no result: the fixed wording, the regulators' own sites, tips, and the other register. */
export function NotFound({ country, q }: { country: string; q: string }) {
  const other = countryInfo(otherCountry(country));
  return (
    <section className="panel stack" aria-labelledby="miss-heading">
      <h2 id="miss-heading" style={{ fontSize: 20 }}>
        No entry found
      </h2>
      <p>{MISS_TEXT}</p>
      <div className="row">
        {COUNTRIES.map((c) => (
          <a key={c.code} className="btn btn-ghost" href={c.site} target="_blank" rel="noopener noreferrer">
            {c.regulator} register ↗
          </a>
        ))}
      </div>
      <div className="stack-sm">
        <p className="label">Search tips</p>
        <ul style={{ margin: 0, paddingLeft: 20 }} className="muted">
          {SEARCH_TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      {other.code !== country ? (
        <p>
          <a href={pageUrl({ country: other.code, q })}>Try the {other.register} instead</a>
        </p>
      ) : null}
    </section>
  );
}

/** 429: the wait in seconds, a bar counting down, and Try again disabled until the wait is over. */
export function RateLimited({ seconds, onRetry, elapsed }: { seconds: number; onRetry: () => void; elapsed?: number }) {
  const [passed, setPassed] = useState(elapsed ?? 0);
  useEffect(() => {
    if (elapsed !== undefined) return;
    const started = Date.now();
    const t = setInterval(() => setPassed((Date.now() - started) / 1000), 250);
    return () => clearInterval(t);
  }, [elapsed, seconds]);
  const s = retryState(seconds, passed);
  return (
    <section className="alert stack-sm" role="alert">
      <p>{s.done ? "You can search again now." : `Too many searches from this address. Try again in ${s.left} seconds.`}</p>
      <div className="bar" role="progressbar" aria-label="Wait before searching again" aria-valuemin={0} aria-valuemax={Math.ceil(seconds)} aria-valuenow={s.left}>
        <span style={{ width: `${Math.round(s.fraction * 100)}%` }} />
      </div>
      <div>
        <button type="button" className="btn" disabled={!s.done} onClick={onRetry}>
          Try again
        </button>
      </div>
    </section>
  );
}

/** No network, a server error, or the API's own 400 message. */
export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <section className="alert stack-sm" role="alert">
      <p>{message}</p>
      {onRetry ? (
        <div>
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : null}
    </section>
  );
}
