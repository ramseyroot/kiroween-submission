// The one style sheet of the site, as a string the root layout (and Storybook) puts in a <style> tag.
// Colours are the ten tokens of the design brief (docs/ui-brief.md, section 3), in light and dark values.
// Every class that sets a background also sets its text colour. No surface uses a fixed hex: the flag colours on
// the country tiles and the Kiro logo are drawn by their components.

/** The design tokens. Kept as data so tests and stories can read them. */
export const TOKENS = {
  light: {
    bg: "#F6F6F3",
    surface: "#FFFFFF",
    sunk: "#F0F0EB",
    ink: "#14161A",
    ink2: "#464B53",
    ink3: "#626871",
    rule: "#DCDBD4",
    accent: "#2440B3",
    danger: "#B42318",
    code: "#14161A",
  },
  dark: {
    bg: "#0E1012",
    surface: "#16191C",
    sunk: "#1C2024",
    ink: "#ECEDEE",
    ink2: "#B9BEC5",
    ink3: "#9399A1",
    rule: "#2C3136",
    accent: "#9DB1FF",
    danger: "#FF8A80",
    code: "#08090A",
  },
} as const;

type Scheme = keyof typeof TOKENS;

function vars(scheme: Scheme): string {
  const t = TOKENS[scheme];
  return [
    ...Object.entries(t).map(([k, v]) => `--${k}: ${v};`),
    // Text on an ink fill is the page background colour. Code text is always light.
    `--on-ink: ${t.bg};`,
    `--code-fg: #ECEDEE;`,
    `color-scheme: ${scheme};`,
  ].join(" ");
}

const FONTS = [
  ["IBM Plex Sans", "ibm-plex-sans", [400, 500, 600, 700]],
  ["IBM Plex Mono", "ibm-plex-mono", [400, 500]],
] as const;

const FONT_FACES = FONTS.flatMap(([family, file, weights]) =>
  weights.map(
    (w) => `@font-face { font-family: "${family}"; font-style: normal; font-weight: ${w}; font-display: swap; src: url("/fonts/${file}-${w}.woff2") format("woff2"); }`,
  ),
).join("\n");

export const THEME_CSS = `
${FONT_FACES}
:root { ${vars("light")}
  --sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
@media (prefers-color-scheme: dark) { :root { ${vars("dark")} } }

*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: var(--sans); font-size: 16px; line-height: 1.5; overflow-wrap: break-word; }
h1, h2, h3, h4 { font-weight: 600; letter-spacing: -0.015em; color: var(--ink); margin: 0; }
h1 { font-size: 32px; line-height: 40px; }
h2 { font-size: 24px; line-height: 32px; }
h3 { font-size: 18px; line-height: 26px; }
p { margin: 0; }
a { color: var(--accent); text-underline-offset: 2px; }
code, kbd, .mono { font-family: var(--mono); font-size: 0.92em; }
img, svg { max-width: 100%; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
button, input, select, textarea { font: inherit; color: inherit; }
@media (max-width: 640px) { h1 { font-size: 26px; line-height: 34px; } h2 { font-size: 21px; line-height: 28px; } }

/* Layout */
.wrap { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
@media (max-width: 640px) { .wrap { padding: 0 16px; } }
.section { padding: 56px 0; }
.section + .section { border-top: 1px solid var(--rule); }
@media (max-width: 640px) { .section { padding: 32px 0; } }
.stack { display: grid; gap: 16px; align-content: start; }
.stack-sm { display: grid; gap: 8px; align-content: start; }
.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.split { display: grid; gap: 32px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 900px) { .split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .split.aside { grid-template-columns: 240px minmax(0, 1fr); } }
.cards { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
/* Only hide, never set a display, so each element keeps its own layout (flex, grid) where it shows. */
@media (max-width: 899px) { .hide-sm { display: none !important; } }
@media (min-width: 900px) { .show-sm { display: none !important; } }

/* Text */
.lead { font-size: 18px; line-height: 28px; color: var(--ink2); }
.muted { color: var(--ink2); }
.small { font-size: 14px; line-height: 20px; }
.label { font-family: var(--mono); font-size: 12px; line-height: 16px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink3); font-weight: 500; }
.num { font-family: var(--mono); font-variant-numeric: tabular-nums; }

/* Surfaces */
.panel { background: var(--surface); color: var(--ink); border: 1px solid var(--rule); border-radius: 4px; padding: 20px; }
.panel-sunk { background: var(--sunk); color: var(--ink); border: 1px solid var(--rule); border-radius: 4px; padding: 16px; }
.dashed { border-style: dashed; }
.note { background: var(--sunk); color: var(--ink2); border-left: 3px solid var(--ink3); padding: 12px 14px; font-size: 14px; line-height: 20px; }
.alert { background: var(--surface); color: var(--ink); border: 1px solid var(--danger); border-left-width: 4px; padding: 12px 14px; border-radius: 4px; }
hr, .hr { border: 0; border-top: 1px solid var(--rule); margin: 0; }

/* Controls: every control is at least 44 px tall */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 18px; border-radius: 4px; border: 1px solid var(--ink); background: var(--surface); color: var(--ink); font-weight: 600; font-size: 15px; text-decoration: none; cursor: pointer; white-space: nowrap; }
.btn-primary { background: var(--ink); color: var(--on-ink); }
.btn-ghost { border-color: var(--rule); }
.btn-danger { border-color: var(--danger); color: var(--danger); background: var(--surface); }
.btn:disabled, .btn[aria-disabled="true"] { opacity: 0.55; cursor: not-allowed; }
.btn-block { width: 100%; }
.field { display: block; width: 100%; min-height: 44px; padding: 0 12px; border: 1px solid var(--ink3); border-radius: 4px; background: var(--surface); color: var(--ink); font-size: 16px; }
.field:disabled { background: var(--sunk); }
.field-label { display: block; font-weight: 600; font-size: 14px; margin-bottom: 6px; }
.hint { font-size: 13px; line-height: 18px; color: var(--ink3); margin-top: 6px; }
.chip { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border: 1px solid var(--rule); border-radius: 4px; background: var(--surface); color: var(--ink); font-size: 15px; text-decoration: none; cursor: pointer; }
.chip[aria-pressed="true"], .chip[aria-current="true"], .chip.on { border: 2px solid var(--ink); font-weight: 600; }
.chip .mono { color: var(--ink3); font-size: 12px; }
.linkish { background: none; border: 0; padding: 0; color: var(--accent); text-decoration: underline; cursor: pointer; min-height: 44px; }

/* Country tiles: the flag swatch is the only fixed colour, drawn inline by the component */
.tiles { display: flex; flex-wrap: wrap; gap: 12px; border: 0; margin: 0; padding: 0; }
.tile { position: relative; display: flex; gap: 12px; align-items: center; min-height: 64px; min-width: 220px; flex: 1 1 220px; padding: 12px 14px; border: 1px solid var(--rule); border-radius: 4px; background: var(--surface); color: var(--ink); cursor: pointer; }
.tile input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.tile.on { border: 2px solid var(--ink); padding: 11px 13px; }
.tile:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
.flag { display: flex; width: 36px; height: 24px; flex: none; border: 1px solid var(--rule); }
.flag.h { flex-direction: column; }
.flag span { flex: 1; }
.flag.sm { width: 21px; height: 14px; }

.tile:has(input:checked) { border: 2px solid var(--ink); padding: 11px 13px; }
.chip { position: relative; }
.chip input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.chip:has(input:checked) { border: 2px solid var(--ink); font-weight: 600; }
.chip:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }

/* Account menu: a side list on desktop, a tab row on phones */
.side-menu { display: grid; gap: 2px; align-content: start; }
.side-menu a { display: flex; align-items: center; min-height: 44px; padding: 0 12px; color: var(--ink2); text-decoration: none; border-left: 2px solid transparent; }
.side-menu a[aria-current="page"], .side-menu a[aria-current="true"] { color: var(--ink); font-weight: 600; border-left-color: var(--ink); background: var(--surface); }
.tabrow { display: flex; gap: 4px; overflow-x: auto; border-bottom: 1px solid var(--rule); scrollbar-width: none; }
.tabrow a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; color: var(--ink2); text-decoration: none; white-space: nowrap; border-bottom: 2px solid transparent; }
.tabrow a[aria-current="page"] { color: var(--ink); font-weight: 600; border-bottom-color: var(--ink); }

/* Status badges: told apart by shape, never by traffic-light colour */
.badge { display: inline-flex; align-items: center; min-height: 24px; padding: 0 8px; border-radius: 3px; font-size: 13px; font-weight: 600; line-height: 20px; border: 1px solid var(--ink); white-space: nowrap; }
.badge-solid { background: var(--ink); color: var(--on-ink); }
.badge-outline { background: var(--surface); color: var(--ink); }
.badge-struck { background: var(--sunk); color: var(--ink); text-decoration: line-through; }
.badge-dashed { background: transparent; color: var(--ink2); border: 1px dashed var(--ink3); }
.tag { font-family: var(--mono); font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink2); }

/* Tables: wide tables scroll inside their own box */
.table-box { overflow-x: auto; border: 1px solid var(--rule); border-radius: 4px; background: var(--surface); }
table.data { width: 100%; border-collapse: collapse; font-size: 15px; }
table.data th, table.data td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--rule); vertical-align: top; }
table.data th { font-family: var(--mono); font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink3); font-weight: 500; white-space: nowrap; }
table.data tr:last-child td { border-bottom: 0; }
table.data td.n, table.data th.n { text-align: right; font-family: var(--mono); font-variant-numeric: tabular-nums; }
table.data th[scope="row"] { position: sticky; left: 0; background: var(--surface); z-index: 1; }
table.data tfoot td { font-weight: 600; border-top: 2px solid var(--ink); }

/* Code */
.code { display: block; margin: 0; padding: 16px; overflow-x: auto; border-radius: 4px; background: var(--code); color: var(--code-fg); font-family: var(--mono); font-size: 13px; line-height: 21px; white-space: pre; max-width: 100%; }
.chipcode { font-family: var(--mono); font-size: 13px; background: var(--sunk); color: var(--ink); padding: 2px 6px; border-radius: 3px; overflow-wrap: anywhere; }

/* Facts list */
.facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 16px; margin: 0; font-size: 15px; }
.facts dt { color: var(--ink3); }
.facts dd { margin: 0; overflow-wrap: anywhere; }

/* Meter */
.bar { height: 8px; background: var(--sunk); border: 1px solid var(--rule); border-radius: 2px; overflow: hidden; }
.bar > span { display: block; height: 100%; background: var(--ink); }

/* Rows that scroll sideways inside their own box (category buttons on phones) */
.scroll-row { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: thin; }
.scroll-row > * { flex: none; }

/* Result card */
.result { background: var(--surface); color: var(--ink); border: 1px solid var(--rule); border-radius: 4px; overflow: hidden; }
.result-body { padding: 18px 20px; display: grid; gap: 12px; }
.result-strip { background: var(--sunk); color: var(--ink2); border-top: 1px solid var(--rule); padding: 8px 20px; display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: center; font-size: 13px; }
.result-strip a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
.stepnum { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; flex: none; border: 1px solid var(--ink); border-radius: 50%; font-family: var(--mono); font-size: 12px; font-weight: 500; }
.searchbar { display: flex; flex-wrap: wrap; gap: 8px; }
.searchbar .field { flex: 1 1 220px; min-width: 0; }
.dim { opacity: 0.55; }

/* Shell */
.site-header { background: var(--surface); color: var(--ink); border-bottom: 1px solid var(--rule); position: relative; z-index: 2; }
.site-header .wrap { display: flex; align-items: center; gap: 16px; min-height: 56px; }
.brand { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink); text-decoration: none; }
.nav { display: flex; align-items: center; gap: 4px; flex: 1; }
.nav a, .navlink { display: inline-flex; align-items: center; min-height: 44px; padding: 0 10px; color: var(--ink2); text-decoration: none; font-size: 15px; font-weight: 500; border-bottom: 2px solid transparent; }
.nav a[aria-current="page"], .navlink[aria-current="page"] { color: var(--ink); border-bottom-color: var(--ink); }
.nav a:hover { color: var(--ink); }
.nav-end { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.menu { position: relative; }
.menu > summary { list-style: none; cursor: pointer; }
.menu > summary::-webkit-details-marker { display: none; }
.menu-panel { position: absolute; right: 0; top: calc(100% + 6px); min-width: 220px; background: var(--surface); color: var(--ink); border: 1px solid var(--rule); border-radius: 4px; padding: 6px; display: grid; box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
.menu-panel a, .menu-panel button { display: flex; align-items: center; min-height: 44px; padding: 0 12px; color: var(--ink); text-decoration: none; background: none; border: 0; text-align: left; width: 100%; cursor: pointer; font-size: 15px; }
.menu-panel a[aria-current="page"] { font-weight: 600; }
.menu-panel hr { margin: 6px 0; }
.site-main { min-height: 60vh; }
.site-footer { background: var(--surface); color: var(--ink2); border-top: 1px solid var(--rule); margin-top: 56px; font-size: 14px; }
.site-footer .wrap { padding-top: 40px; padding-bottom: 32px; }
.footer-grid { display: grid; gap: 32px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 900px) { .footer-grid { grid-template-columns: 2fr 1fr 1fr 1fr; } }
.footer-grid ul { list-style: none; margin: 0; padding: 0; display: grid; }
.footer-grid li a { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink2); text-decoration: none; }
.footer-grid li a:hover { color: var(--ink); text-decoration: underline; }
.footer-base { display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; align-items: center; border-top: 1px solid var(--rule); margin-top: 32px; padding-top: 16px; }
.kiro { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--ink); font-weight: 600; text-decoration: none; }

.sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.skip { position: absolute; left: 8px; top: -60px; background: var(--ink); color: var(--on-ink); padding: 10px 14px; z-index: 10; }
.skip:focus { top: 8px; }
`;
