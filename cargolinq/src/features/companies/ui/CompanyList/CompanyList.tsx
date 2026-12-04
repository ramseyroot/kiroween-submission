import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { CompanyCard } from "../../../../shared/ui/CompanyCard/CompanyCard.tsx";
import { EmptyState } from "../../../../shared/ui/EmptyState/EmptyState.tsx";
import { formatNumber } from "../../../../shared/ui/format.ts";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { CardPage } from "../../domain.ts";
import styles from "./CompanyList.module.css";

/** The list page body. It receives a view state made from the `companies.list` result. */
export function CompanyList({ page, nextHref }: { page: ViewState<CardPage>; nextHref?: string }) {
  if (page.status === "loading") {
    return (
      <div className={styles.grid} aria-busy="true" aria-label="Loading companies">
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
  if (page.status === "empty") return <EmptyState title="No companies are listed yet." icon="truck" />;
  if (page.status === "error") return <Toast display={page.display} />;
  const { items, total } = page.value;
  return (
    <section className={styles.list} aria-label="Companies">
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
