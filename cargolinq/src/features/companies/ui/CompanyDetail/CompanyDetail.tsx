import { ButtonLink } from "../../../../shared/ui/Button/Button.tsx";
import { TagBadge } from "../../../../shared/ui/Badge/Badge.tsx";
import { formatDate, formatNumber, label } from "../../../../shared/ui/format.ts";
import { Icon, vehicleIcon } from "../../../../shared/ui/Icon/Icon.tsx";
import { Toast } from "../../../../shared/ui/Toast/Toast.tsx";
import type { ViewState } from "../../../../shared/ui/view-state.ts";
import type { CompanyView } from "../../domain.ts";
import styles from "./CompanyDetail.module.css";

const BACK = "/companies";

/**
 * The page of one company, in full-width bands. A company that is not on the platform (tag "No account") shows its
 * contact details, where they came from and when, and a clear statement that it has no account here. Nothing else.
 */
export function CompanyDetail({ company }: { company: ViewState<CompanyView> }) {
  if (company.status === "loading") {
    return (
      <div className="page" aria-busy="true" aria-label="Loading company">
        <div className={styles.bone} style={{ width: 140, height: 16 }} />
        <div className={styles.bone} style={{ width: "min(420px, 80%)", height: 40 }} />
        <div className="split">
          <div className={`rail ${styles.block}`} />
          <div className={`content ${styles.block}`} />
        </div>
      </div>
    );
  }
  if (company.status === "empty") {
    return (
      <div className="page">
        <p>There is nothing to show for this company.</p>
      </div>
    );
  }
  if (company.status === "error") {
    return (
      <div className={`page ${styles.error}`}>
        <Toast display={company.display} />
        <ButtonLink href={BACK}>Back to all companies</ButtonLink>
      </div>
    );
  }
  const c = company.value;
  const noAccount = c.tag === "No account";
  const place = `${c.city} · ${c.region}`;
  return (
    <article>
      <div className={styles.band}>
        <div className={styles.bandInner}>
          <a href={BACK} className={styles.back}>
            <span aria-hidden="true">←</span> Back to all companies
          </a>
          <div className={styles.title}>
            <h1 className={styles.h1}>{c.name}</h1>
            <TagBadge tag={c.tag} />
          </div>
          <p className={styles.place}>
            <Icon name="place" size={20} />
            {place}
          </p>
          {noAccount ? (
            <div className={styles.noAccount}>
              <p className={styles.noAccountTitle}>This company has no account on CargoLinQ.</p>
              <p>We found these contact details in a public source. They have not been checked, and there are no vehicles, services or prices on file.</p>
              {c.source ? (
                <p className={styles.source}>
                  <strong>Source:</strong>
                  <a href={c.source.url} rel="noreferrer nofollow" className={styles.sourceLink}>
                    {c.source.name} <span aria-hidden="true">↗</span>
                  </a>
                  <span className={styles.muted}>Fetched {formatDate(c.source.fetchedAt)}</span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="page">
        <div className="split">
          <aside aria-labelledby="contact" className={`rail ${styles.contact}`}>
            <h2 id="contact" className={styles.h2small}>
              Contact
            </h2>
            {c.phones.map((phone, i) => (
              <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`${styles.phone} ${i === 0 ? styles.first : ""}`}>
                <Icon name="phone" size={22} />
                <span className={styles.phoneText}>
                  <span className={styles.phoneNumber}>{phone}</span>
                  <span className={styles.tap}>Tap to call</span>
                </span>
              </a>
            ))}
            {c.email ? (
              <a href={`mailto:${c.email}`} className={styles.mail}>
                <Icon name="mail" size={22} />
                <span>{c.email}</span>
              </a>
            ) : null}
            <dl className={styles.facts}>
              <dt>Email</dt>
              <dd>{c.email ?? "Not on file"}</dd>
              <dt>Address</dt>
              <dd>{c.address ?? "Not on file"}</dd>
              <dt>City</dt>
              <dd>{place}</dd>
            </dl>
          </aside>

          <div className={`content ${styles.main}`}>
            {noAccount ? (
              <section className={styles.notOnFile} aria-labelledby="not-on-file">
                <Icon name="warning" size={28} />
                <h2 id="not-on-file" className={styles.notOnFileTitle}>
                  Vehicles, services and prices are not on file
                </h2>
                <p>Call the company to ask what it carries, where it goes and what it charges.</p>
              </section>
            ) : (
              <>
                <section className={styles.section} aria-labelledby="vehicles">
                  <h2 id="vehicles" className={styles.h2}>
                    Vehicles <span className={styles.count}>· {c.vehicles.length}</span>
                  </h2>
                  {c.vehicles.length === 0 ? (
                    <p className={styles.muted}>No vehicles listed yet.</p>
                  ) : (
                    <div className={styles.vehicles}>
                      {c.vehicles.map((v) => (
                        <div key={v.id} className={styles.vehicle}>
                          <div className={styles.vehicleTop}>
                            <Icon name={vehicleIcon(v.type)} size={28} />
                            {v.refrigerated ? (
                              <span className={styles.cold}>
                                <Icon name="cold" size={14} />
                                Refrigerated
                              </span>
                            ) : null}
                          </div>
                          <span className={styles.vehicleType}>{label(v.type)}</span>
                          <span className={styles.vehicleSize}>
                            <span>
                              <strong>{formatNumber(v.capacityKg)}</strong> kg
                            </span>
                            <span>{v.volumeM3 === null ? "Volume not given" : `${formatNumber(v.volumeM3)} m³`}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={styles.section} aria-labelledby="services">
                  <h2 id="services" className={styles.h2}>
                    Services and prices
                  </h2>
                  {c.services.length === 0 ? <p className={styles.muted}>No services listed yet.</p> : null}
                  {c.services.map((svc) => (
                    <div key={svc.id} className={styles.service}>
                      <div className={styles.cargo}>
                        {svc.cargoTypes.map((t) => (
                          <span key={t}>{label(t)}</span>
                        ))}
                      </div>
                      <div className={styles.regions}>
                        <span className={styles.caps}>Regions served</span>
                        <div className={styles.chips}>
                          {svc.regions.map((r) => (
                            <span key={r}>{r}</span>
                          ))}
                        </div>
                      </div>
                      <div className={`${styles.price} ${svc.priceRule ? styles.priceSet : ""}`}>
                        <span className={styles.caps}>Price, as set by the company</span>
                        <p>{svc.priceRule ? svc.priceRule : "No price given. Call for a quote."}</p>
                      </div>
                    </div>
                  ))}
                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
