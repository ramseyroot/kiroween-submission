import { TagBadge } from "../Badge/Badge.tsx";
import { label } from "../format.ts";
import { Icon, cargoIcon, vehicleIcon } from "../Icon/Icon.tsx";
import styles from "./CompanyCard.module.css";

/**
 * What a company card shows. Declared here, not imported, because the companies and the search features each own a
 * `Card` type and a shared part may not import a feature (rule R42). Both types fit this one.
 */
export type CardView = {
  id: string;
  name: string;
  city: string;
  region: string;
  tag: string;
  cargoTypes: readonly string[];
  vehicleTypes: readonly string[];
  details: "known" | "unknown";
};

const BAR: Record<string, string | undefined> = { Verified: styles.barVerified, Pending: styles.barPending };

/** One company in a list or in search results. The whole card links to the company page. */
export function CompanyCard({ card }: { card: CardView }) {
  const unknown = card.details === "unknown";
  return (
    <a href={`/companies/${encodeURIComponent(card.id)}`} className={`${styles.card} ${unknown ? styles.dashed : ""}`} data-testid="company-card">
      <span className={`${styles.bar} ${BAR[card.tag] ?? ""}`} aria-hidden="true" />
      <span className={styles.body}>
        <span className={styles.head}>
          <span className={styles.names}>
            <span className={styles.name}>{card.name}</span>
            <span className={styles.place}>
              {card.city} · {card.region}
            </span>
          </span>
          <TagBadge tag={card.tag} />
        </span>
        {unknown ? (
          <span className={styles.unknown}>
            <strong>Details unknown.</strong> Only contact details are on file. Ask about cargo and vehicles first.
          </span>
        ) : (
          <span className={styles.facts}>
            {card.cargoTypes.length > 0 ? (
              <span className={styles.chips}>
                <span className="visually-hidden">Cargo: </span>
                {card.cargoTypes.map((c) => (
                  <span key={c} className={styles.chip}>
                    <Icon name={cargoIcon(c)} size={16} />
                    {label(c)}
                  </span>
                ))}
              </span>
            ) : null}
            {card.vehicleTypes.length > 0 ? (
              <span className={styles.vehicles}>
                <Icon name={vehicleIcon(card.vehicleTypes[0] ?? "truck")} size={18} />
                <span className="visually-hidden">Vehicles: </span>
                {card.vehicleTypes.map(label).join(" · ")}
              </span>
            ) : null}
          </span>
        )}
        <span className={styles.cta}>{unknown ? "View contact details" : "View company"} →</span>
      </span>
    </a>
  );
}
