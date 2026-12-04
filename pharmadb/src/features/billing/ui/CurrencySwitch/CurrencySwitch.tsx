import { CURRENCIES } from "../billing-view.ts";
import type { Currency } from "../billing-view.ts";

/** USD / NGN / GHS as links (`?currency=GHS`), so it works without JavaScript and the address keeps the choice. */
export function CurrencySwitch({ current, path }: { current: Currency; path: string }) {
  return (
    <nav aria-label="Currency" className="row" style={{ gap: 4 }}>
      {CURRENCIES.map((c) => (
        <a key={c} href={c === "USD" ? path : `${path}?currency=${c}`} className="chip mono" aria-current={c === current ? "true" : undefined} style={{ fontSize: 13 }}>
          {c}
        </a>
      ))}
    </nav>
  );
}
