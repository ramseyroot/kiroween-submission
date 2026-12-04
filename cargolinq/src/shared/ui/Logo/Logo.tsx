import styles from "./Logo.module.css";

/** The CargoLinQ mark from docs/design/logo. `small` is the yellow square (≤40px), `mono` is for dark bands. */
export function Logo({ variant = "small", size = 32, wordmark = true }: { variant?: "small" | "mono"; size?: number; wordmark?: boolean }) {
  const mono = variant === "mono";
  return (
    <span className={styles.logo}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <rect width="100" height="100" rx="20" fill="#FFC72C" />
        <rect x="12" y="28" width="47" height="33" fill="#111511" />
        <path d="M61 37H74L85 49V61H61Z" fill="#111511" />
        {mono ? <path d="M65 41H72L79 49H65Z" fill="#FFC72C" /> : null}
        <circle cx="27" cy="66" r="12.5" fill="#FFC72C" />
        <circle cx="27" cy="66" r="10" fill="#111511" />
        <circle cx="72" cy="66" r="13" fill="#FFC72C" />
        <circle cx="72" cy="66" r="8" fill="none" stroke="#111511" strokeWidth="6" />
        <path d="M77.8 71.8 85 79" stroke="#111511" strokeWidth="6" strokeLinecap="square" />
      </svg>
      {wordmark ? (
        <span className={styles.word}>
          CargoLin<span className={styles.q}>Q</span>
        </span>
      ) : (
        <span className="visually-hidden">CargoLinQ</span>
      )}
    </span>
  );
}
