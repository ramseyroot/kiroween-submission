import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { CompanyCard } from "../../../../shared/ui/CompanyCard/CompanyCard.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { formatNumber } from "../../../../shared/ui/format.ts";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { SearchResult } from "../../domain.ts";
import styles from "./SearchResults.module.css";

/** The result list. It receives a view state made from the `search.run` result. An error replaces only this area. */
export function SearchResults({ result, nextHref }: { result: ViewState<SearchResult>; nextHref?: string }) {
  if (result.status === "loading") {
    return (
      <div className={styles.grid} aria-busy="true" aria-label="Loading results">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={styles.skeleton}>
            <div className={styles.bone} style={{ width: "60%", height: 18 }} />
            <div className={styles.bone} style={{ width: "40%", height: 14 }} />
            <div className={styles.bone} style={{ width: "50%", height: 30 }} />
          </div>
        ))}
      </div>
    );
  }
  if (result.status === "empty") {
    return (
      <EmptyState
        title="No companies fit these filters. Try fewer filters."
        action={
          <ButtonLink href="/search" variant="quiet">
            Clear all filters
          </ButtonLink>
        }
      />
    );
  }
  if (result.status === "error") return <Toast display={result.display} />;
  const { items, total } = result.value;
  return (
    <section className={styles.results} aria-label="Results">
      <div className={styles.grid}>
        {items.map((card) => (
          <CompanyCard key={card.id} card={card} />
        ))}
      </div>
      <nav aria-label="Pages" className={styles.pages}>
        <span className={styles.count}>
          Showing {formatNumber(items.length)} of {formatNumber(total)}
        </span>
        {nextHref ? <ButtonLink href={nextHref}>Next page →</ButtonLink> : null}
      </nav>
    </section>
  );
}
