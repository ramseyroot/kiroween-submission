"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CountryPicker } from "../../../../shared/ui/CountryPicker/CountryPicker.tsx";
import { SOURCE_ERRORS_NOTE } from "../../../../shared/ui/shell-view.ts";
import { CATEGORY_FILTER, countryInfo, errorText, EXAMPLES, pageUrl, parsePageParams, searchLabel, searchUrl, summaryLine } from "../check-view.ts";
import type { Category, Country, Hit } from "../check-view.ts";
import { CheckGuide } from "./CheckGuide.tsx";
import { ResultCard } from "./ResultCard.tsx";
import { ErrorNote, NotFound, RateLimited } from "./ResultsStates.tsx";

export type CheckState =
  | { status: "idle" }
  | { status: "loading"; results: Hit[] }
  | { status: "done"; results: Hit[] }
  | { status: "error"; message: string; retryAfter?: number | null; rateLimited?: boolean };

type Search = { country: Country; q: string; category: Category | null };

/**
 * Check and Results. With no search it shows Check (register tiles, the search, examples and the guide). With a
 * search it shows Results. It calls the public search API of its own origin, keeps the search in the address so a
 * result can be shared, and makes the back button work. Everything it shows is drawn by `CheckView`.
 */
export function CheckPage({ initialCountry, initialQuery, initialCategory = null, heading }: { initialCountry: Country; initialQuery: string; initialCategory?: Category | null; heading: string }) {
  const [search, setSearch] = useState<Search>({ country: initialCountry, q: initialQuery, category: initialCategory });
  const [state, setState] = useState<CheckState>(initialQuery.trim() !== "" ? { status: "loading", results: [] } : { status: "idle" });
  const latest = useRef(0);

  const run = useCallback(async (next: Search, push: boolean) => {
    const text = next.q.trim();
    if (text === "") {
      setState({ status: "idle" });
      if (push) window.history.pushState(null, "", pageUrl(next));
      return;
    }
    if (push) window.history.pushState(null, "", pageUrl({ ...next, q: text }));
    const ticket = ++latest.current;
    setState((s) => ({ status: "loading", results: s.status === "done" || s.status === "loading" ? s.results : [] }));
    try {
      const res = await fetch(searchUrl({ ...next, q: text }), { headers: { accept: "application/json" } });
      const body: unknown = await res.json().catch(() => null);
      if (ticket !== latest.current) return;
      if (!res.ok) {
        const retry = Number(res.headers.get("retry-after"));
        const retryAfter = Number.isFinite(retry) && retry > 0 ? retry : null;
        setState({ status: "error", message: errorText(res.status, body, retryAfter), retryAfter, rateLimited: res.status === 429 });
        return;
      }
      setState({ status: "done", results: (body as { data?: { results?: Hit[] } } | null)?.data?.results ?? [] });
    } catch {
      if (ticket === latest.current) setState({ status: "error", message: errorText(0, null) });
    }
  }, []);

  // A search in the address when the page opens.
  useEffect(() => {
    if (initialQuery.trim() !== "") void run({ country: initialCountry, q: initialQuery, category: initialCategory }, false);
  }, [initialCountry, initialQuery, initialCategory, run]);

  // The back and forward buttons.
  useEffect(() => {
    const onPop = () => {
      const p = parsePageParams(new URLSearchParams(window.location.search));
      setSearch(p);
      void run(p, false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [run]);

  return (
    <CheckView
      heading={heading}
      search={search}
      state={state}
      onChange={(patch) => setSearch((s) => ({ ...s, ...patch }))}
      onSubmit={() => void run(search, true)}
      onExample={(q) => {
        const next = { ...search, q, category: null };
        setSearch(next);
        void run(next, true);
      }}
      onCategory={(category) => {
        const next = { ...search, category };
        setSearch(next);
        void run(next, true);
      }}
      onRetry={() => void run(search, false)}
    />
  );
}

export type CheckViewProps = {
  heading: string;
  search: Search;
  state: CheckState;
  onChange: (patch: Partial<Search>) => void;
  onSubmit: () => void;
  onExample: (q: string) => void;
  onCategory: (category: Category | null) => void;
  onRetry: () => void;
  /** Seconds already waited on a 429 (stories only; the page counts down by itself). */
  rateElapsed?: number;
};

/** Draws Check or Results from props only, so every state has a story. */
export function CheckView(props: CheckViewProps) {
  return props.state.status === "idle" ? <CheckLayout {...props} /> : <ResultsLayout {...props} />;
}

function SearchField({ search, onChange, id }: { search: Search; onChange: CheckViewProps["onChange"]; id: string }) {
  return (
    <input
      id={id}
      name="q"
      type="search"
      className="field"
      value={search.q}
      onChange={(e) => onChange({ q: e.target.value })}
      maxLength={100}
      autoComplete="off"
      enterKeyHint="search"
      placeholder="Name, brand, ingredient or registration number"
    />
  );
}

function CheckLayout({ heading, search, onChange, onSubmit, onExample }: CheckViewProps) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <div className="wrap">
      <section style={{ padding: "32px 0 48px" }}>
        <div className="stack" style={{ maxWidth: 760, gap: 20 }}>
          <div className="stack-sm">
            <p className="label">Product check</p>
            <h1>{heading}</h1>
            <p className="lead">Pick a register, search once, and read what it lists. No account needed.</p>
          </div>
          <form role="search" onSubmit={submit} className="stack" style={{ gap: 20 }}>
            <div className="stack-sm">
              <p className="row" style={{ gap: 10 }}>
                <span className="stepnum" aria-hidden="true">
                  1
                </span>
                <strong style={{ fontWeight: 600 }}>Choose a register</strong>
              </p>
              <CountryPicker value={search.country} onChange={(country) => onChange({ country })} />
            </div>
            <div className="stack-sm">
              <label htmlFor="q" className="row" style={{ gap: 10 }}>
                <span className="stepnum" aria-hidden="true">
                  2
                </span>
                <strong style={{ fontWeight: 600 }}>{searchLabel(search.country)}</strong>
              </label>
              <div className="searchbar">
                <SearchField id="q" search={search} onChange={onChange} />
                <button type="submit" className="btn btn-primary">
                  Check
                </button>
              </div>
            </div>
            <div className="row">
              <span className="label">Try</span>
              {EXAMPLES.map((e) => (
                <button key={e.q} type="button" className="chip" onClick={() => onExample(e.q)}>
                  {e.q} <span className="mono">{e.hint}</span>
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>
      <CheckGuide />
    </div>
  );
}

function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = typeof window === "undefined" ? path : new URL(path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" className="btn btn-ghost" onClick={() => void copy()} aria-live="polite">
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

function CategoryLinks({ search, onCategory, variant }: { search: Search; onCategory: CheckViewProps["onCategory"]; variant: "side" | "row" }) {
  const links = CATEGORY_FILTER.map((c) => (
    <a
      key={c.label}
      href={pageUrl({ ...search, category: c.value })}
      className={variant === "row" ? "chip" : undefined}
      aria-current={search.category === c.value ? "true" : undefined}
      onClick={(e) => {
        e.preventDefault();
        onCategory(c.value);
      }}
    >
      {c.label}
    </a>
  ));
  return variant === "side" ? (
    <nav aria-label="Category" className="stack-sm">
      <p className="label">Category</p>
      <div className="side-menu cat-side">{links}</div>
    </nav>
  ) : (
    <nav aria-label="Category" className="scroll-row show-sm">
      {links}
    </nav>
  );
}

function ResultsLayout({ search, state, onChange, onSubmit, onCategory, onRetry, rateElapsed }: CheckViewProps) {
  const info = countryInfo(search.country);
  const results = state.status === "done" || state.status === "loading" ? state.results : [];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  const share = pageUrl(search);
  return (
    <div className="wrap">
      <h1 className="sr">Search results</h1>
      <form role="search" onSubmit={submit} className="stack-sm" style={{ padding: "24px 0", borderBottom: "1px solid var(--rule)" }}>
        <CountryPicker variant="chips" value={search.country} onChange={(country) => onChange({ country })} legend="Register" />
        <label htmlFor="q-results" className="sr">
          {searchLabel(search.country)}
        </label>
        <div className="searchbar">
          <SearchField id="q-results" search={search} onChange={onChange} />
          <button type="submit" className="btn btn-primary">
            Check
          </button>
        </div>
      </form>

      <div className="split aside" style={{ padding: "24px 0 0" }}>
        <aside className="hide-sm stack" aria-label="Filters">
          <CategoryLinks search={search} onCategory={onCategory} variant="side" />
          <div className="panel-sunk stack-sm small">
            <p className="label">Current register</p>
            <p style={{ fontWeight: 600, fontSize: 15 }}>{info.register}</p>
            <a className="mono" href={info.site} target="_blank" rel="noopener noreferrer">
              {info.siteLabel} ↗
            </a>
            <p className="muted">{SOURCE_ERRORS_NOTE}</p>
          </div>
        </aside>

        <div className="stack" aria-live="polite" aria-busy={state.status === "loading"}>
          <CategoryLinks search={search} onCategory={onCategory} variant="row" />

          {state.status === "loading" ? <p className="muted">Searching the {info.register}…</p> : null}

          {state.status === "done" && results.length > 0 ? (
            <div className="stack-sm">
              <h2 style={{ fontSize: 20 }}>{summaryLine(results.length, search.country)}</h2>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <p className="small muted" style={{ minWidth: 0 }}>
                  Query <span className="chipcode">{search.q.trim()}</span> · <span className="chipcode">{share}</span>
                </p>
                <CopyLink path={share} />
              </div>
            </div>
          ) : null}

          {state.status === "error" && state.rateLimited ? <RateLimited seconds={state.retryAfter ?? 60} onRetry={onRetry} elapsed={rateElapsed} /> : null}
          {state.status === "error" && !state.rateLimited ? <ErrorNote message={state.message} onRetry={onRetry} /> : null}
          {state.status === "done" && results.length === 0 ? <NotFound country={search.country} q={search.q.trim()} /> : null}

          {results.length > 0 ? (
            <div className={`stack${state.status === "loading" ? " dim" : ""}`}>
              {results.map((hit) => (
                <ResultCard key={hit.id} hit={hit} />
              ))}
            </div>
          ) : null}

          {state.status === "done" && results.length > 0 ? (
            <p className="note">
              Status and dates are as the register lists them on the day we read it. {SOURCE_ERRORS_NOTE} Check anything important with the regulator.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
