import type { ReactNode } from "react";
import { CompanyCard } from "../../../../shared/ui/CompanyCard/CompanyCard.tsx";
import { Icon } from "../../../../shared/ui/Icon/Icon.tsx";
import { ServiceCards } from "../../../../shared/ui/ServiceCards/ServiceCards.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { SearchResult } from "../../domain.ts";
import { FilterForm } from "../FilterForm/FilterForm.tsx";
import styles from "./Home.module.css";

const NO_VALUES = { name: null, cargo: null, vehicle: null, minKg: null, region: null };

/**
 * The front page. `examples` is a view state made from a `search.run` with no filters; the section shows only when it
 * is ready, so a failure or an empty directory leaves it out. `aiBox` is the AI box (its own form, so not nested).
 */
export function Home({ examples, aiBox }: { examples: ViewState<SearchResult>; aiBox: ReactNode }) {
  return (
    <main>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.pitch}>
            <p className={styles.eyebrow}>Carrier directory · All 16 regions of Ghana</p>
            <h1 className={styles.h1}>Find the carrier for your load.</h1>
            <p className={styles.lead}>Search transport companies by cargo, vehicle and capacity. Every listing shows if we have checked it.</p>
            <ul className={styles.legend} aria-label="What the tags mean">
              <li>
                <span className={`${styles.tag} ${styles.verified}`}>
                  <Icon name="check" size={14} strokeWidth={3} />
                  Verified
                </span>
                Account checked by us
              </li>
              <li>
                <span className={`${styles.tag} ${styles.pending}`}>
                  <Icon name="clock" size={14} strokeWidth={2.5} />
                  Pending
                </span>
                Account waiting for a check
              </li>
              <li>
                <span className={`${styles.tag} ${styles.none}`}>No account</span>
                From a public source, contact only
              </li>
            </ul>
          </div>
          <div className={styles.card}>
            {aiBox}
            <FilterForm values={NO_VALUES} variant="home" />
          </div>
        </div>
      </section>

      {examples.status === "ready" ? (
        <section className={styles.band} aria-labelledby="examples">
          <div className={styles.inner}>
            <div className={styles.head}>
              <h2 id="examples" className={styles.h2}>
                Example results
              </h2>
              <a href="/search" className={styles.more}>
                Open full search →
              </a>
            </div>
            <div className={styles.grid}>
              {examples.value.items.map((card) => (
                <CompanyCard key={card.id} card={card} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className={`${styles.band} ${styles.panel}`} aria-labelledby="services">
        <div className={styles.inner}>
          <div className={styles.head}>
            <h2 id="services" className={styles.h2}>
              Services
            </h2>
            <a href="/services" className={styles.more}>
              All services →
            </a>
          </div>
          <ServiceCards />
        </div>
      </section>

      <section className={`${styles.band} ${styles.api}`} aria-labelledby="api">
        <div className={`${styles.inner} ${styles.apiInner}`}>
          <div className={styles.apiText}>
            <h2 id="api" className={styles.h2Big}>
              Build on the directory
            </h2>
            <p className={styles.apiLead}>Free to start. Paid plans raise your limits. Create, rotate and revoke keys yourself, and see your calls by endpoint each month.</p>
            <div className={styles.apiActions}>
              <a href="/keys" className={styles.dark}>
                Get an API key
              </a>
              <a href="/pricing" className={styles.outline}>
                See pricing
              </a>
            </div>
          </div>
          <pre className={styles.code}>
            {`curl "$CARGOLINQ_URL/api/v1/search?cargo=food&region=Ashanti" \\\n  -H "Authorization: Bearer `}
            <span className={styles.key}>$CARGOLINQ_KEY</span>
            {`"\n\n{ "data": { "items": [{ "name": "…", "tag": `}
            <span className={styles.str}>"Verified"</span>
            {`, … }],\n            "total": 1, "nextCursor": null } }`}
          </pre>
        </div>
      </section>
    </main>
  );
}
