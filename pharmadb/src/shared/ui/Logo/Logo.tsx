// The PharmaDB entry mark: a P drawn as one line, with one square in its counter for one record found.
// One colour only (currentColor): ink on light, paper on dark. Flag colours never touch it.

/** Stroke and square grow at small sizes so the mark stays readable in a browser tab (design brief, section 4). */
export function markMetrics(size: number): { stroke: number; square: number } {
  if (size <= 20) return { stroke: 3, square: 5 };
  if (size <= 32) return { stroke: 2.5, square: 4.5 };
  return { stroke: 2, square: 4 };
}

export function LogoMark({ size = 28, title }: { size?: number; title?: string }) {
  const { stroke, square } = markMetrics(size);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title ? <title>{title}</title> : null}
      <path d="M9 27V5h8a7 7 0 0 1 0 14H9" stroke="currentColor" strokeWidth={stroke} strokeLinecap="square" strokeLinejoin="miter" />
      <rect x={16.5 - square / 2} y={12 - square / 2} width={square} height={square} fill="currentColor" />
    </svg>
  );
}

/** The lockup: the mark beside "Pharma" in Plex Sans 600 and "DB" in Plex Mono 500. Smallest lockup: 96 px wide. */
export function Logo({ size = 28 }: { size?: number }) {
  const text = Math.round(size * 0.72);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.28), color: "var(--ink)", minWidth: 96 }}>
      <LogoMark size={size} />
      <span style={{ fontSize: text, lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: "var(--sans)", fontWeight: 600 }}>Pharma</span>
        <span style={{ fontFamily: "var(--mono)", fontWeight: 500 }}>DB</span>
      </span>
    </span>
  );
}

/** The app icon: the light mark on an ink rounded square, radius about 22% of the size. */
export function AppIcon({ size = 64 }: { size?: number }) {
  const { stroke, square } = markMetrics(size);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="var(--ink)" />
      <g transform="translate(5 5) scale(0.6875)">
        <path d="M9 27V5h8a7 7 0 0 1 0 14H9" fill="none" stroke="var(--on-ink)" strokeWidth={stroke / 0.6875 / 1.4} strokeLinecap="square" />
        <rect x={16.5 - square / 2} y={12 - square / 2} width={square} height={square} fill="var(--on-ink)" />
      </g>
    </svg>
  );
}
