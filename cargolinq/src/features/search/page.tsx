import { connection } from "next/server.js";
import { getRuntime } from "../../app/runtime.ts";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { formatNumber } from "../../shared/ui/format.ts";
import { Notice } from "../../shared/ui/Notice/Notice.tsx";
import { PageTitle } from "../../shared/ui/PageTitle/PageTitle.tsx";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { noticeText, readQuery, searchUrl } from "./form.ts";
import type { PageParams } from "./form.ts";
import { runSearch } from "./strips/search.run.strip.ts";
import { AiEditor } from "./ui/AiEditor.tsx";
import { FilterForm } from "./ui/FilterForm/FilterForm.tsx";
import { Home } from "./ui/Home/Home.tsx";
import { SearchResults } from "./ui/SearchResults/SearchResults.tsx";
import styles from "./ui/SearchResults/SearchResults.module.css";

// The pages of the search feature, in one file, because a route stub may import only this file (rule R42).

/**
 * The search page. The route stub passes the signed-in principal and the address parameters. The list is always the
 * result of a manual search with the filters in the address. After an AI search the shipper lands here with the filters
 * the model chose, so the list is the same one the filters give, and the shipper can change them.
 * A search the AI chose is not saved again here: `search.ai` already saved it.
 */
export async function SearchPage({ principal, params }: { principal: Principal; params: PageParams }) {
  await connection();
  const q = readQuery(params);
  const runtime = await getRuntime();
  const signedIn = principal.kind !== "anonymous";
  const accountId = principal.kind !== "anonymous" && !q.ai ? principal.accountId : null;
  const result = await runStrip(runSearch, runtime.ports, { accountId, name: q.name, cargo: q.cargo, vehicle: q.vehicle, minKg: q.minKg, region: q.region, cursor: q.cursor, limit: null });
  const state = viewStateOf(toPublicResult(result), (v) => v.total === 0);
  const notice = noticeText(q.notice);
  const next = result.ok && result.value.nextCursor !== null ? searchUrl(result.value.filters, { cursor: result.value.nextCursor, ai: q.ai }) : undefined;
  return (
    <main>
      <div className={styles.band}>
        <div className={styles.bandInner}>
          <PageTitle
            title="Find carriers"
            aside={
              state.status === "ready" ? (
                <>
                  <strong>{formatNumber(state.value.total)} companies</strong> match · Verified first, then by name
                </>
              ) : undefined
            }
          />
          {q.ai ? <Notice tone="info">The AI chose these filters. Change them below and search again.</Notice> : null}
          {notice ? <Notice tone={q.notice === "cap" ? "warn" : "off"}>{notice}</Notice> : null}
          <AiEditor signedIn={signedIn} />
        </div>
      </div>
      <div className="page">
        <div className="split">
          <div className="rail">
            <FilterForm values={{ name: q.name, cargo: q.cargo, vehicle: q.vehicle, minKg: q.minKg, region: q.region }} />
          </div>
          <div className="content">
            <SearchResults result={state} {...(next ? { nextHref: next } : {})} />
          </div>
        </div>
      </div>
    </main>
  );
}

/** The front page: the search form, the AI box and three example results from a search with no filters. */
export async function HomePage({ principal }: { principal: Principal }) {
  await connection();
  const runtime = await getRuntime();
  // As a visitor (accountId null), so the front page saves no search row.
  const result = await runStrip(runSearch, runtime.ports, { accountId: null, name: null, cargo: null, vehicle: null, minKg: null, region: null, cursor: null, limit: 3 });
  return <Home examples={viewStateOf(toPublicResult(result), (v) => v.total === 0)} aiBox={<AiEditor signedIn={principal.kind !== "anonymous"} />} />;
}
