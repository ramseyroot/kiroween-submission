---
created: 2026-12-04
updated: 2026-12-04
---

# CargoLinQ: design handoff

Give this folder to Claude Code together with `docs/ui-contract.md`.

- **The contract decides** what each screen shows, what it sends and the exact words it uses.
- **This folder decides** how it looks.

If the two disagree, follow the contract and flag the gap.

## What's in here

| File | Route(s) | States built in (see `data-props` → Screen state) |
|---|---|---|
| `screens/home.dc.html` | `/` | – |
| `screens/search.dc.html` | `/search` + AI box | ready, loading, empty, message error, reference error · notices `ai`, `cap`, `off` · signed in / visitor · filters open / folded |
| `screens/company.dc.html` | `/companies/<id>` | Verified, Pending, No account · ready, loading, message error, reference error |
| `screens/keys.dc.html` | `/keys` | ready, loading, empty, error · new key shown once |
| `screens/pricing-billing.dc.html` | `/pricing` and `/billing` | mode pricing / billing · ready, loading, error · status Active / Past due / Cancelled |
| `screens/your-company.dc.html` | `/company` | form, visitor, locked · saved (new), saved, field error, reference error |
| `screens/design-reference.dc.html` | – | the style sheet: colour, type, spacing, every badge, button, field, notice and state |
| `logo/*.svg` | – | full mark, small mark (≤40px), one-colour mark, favicon |

### How to read the `.dc.html` files

The `.dc.html` files are design files, not production code. Each one is plain HTML with inline styles, plus a small class at the bottom:

- `<sc-if value="{{x}}">` means "show this when x is true".
- `<sc-for list="{{items}}">` means "repeat this for each item".
- `{{name}}` is a value filled in from `renderVals()`.

Rebuild the screens in your own stack. Take sizes, colours, spacing and order from these files, and copy the markup structure where it helps.

## Tokens

```
--black:        #111511   text, footer, dark buttons
--yellow:       #FFC72C   main action, Pending, logo (black text only on it)
--green:        #0B5D3B   header, Verified, links
--green-tint:   #DCEBE2   success / AI notices, Free badge
--red:          #B42318   errors, Revoke    --red-tint: #FDECEA
--panel:        #F1F4F2   bands, chips, rows
--border:       #D5DDD8   2px borders
--text:         #2C332E   body    --muted: #4B524D   help text
--price-tint:   #FFF4D1   company price text

Fonts:  Barlow Condensed 700 (headings, labels, uppercase) · Barlow 400/600/700 (body)
        system monospace for keys and reference codes
Sizes:  hero 42→82 · page title 32→44 · section 28 · card title 18 · body 16 · help 13
        inputs never below 16px
Radius: 4 badges · 6 fields/buttons · 8 cards
Touch:  44 min · 48 fields · 52–56 main buttons
Layout: container max 1280 · gutters clamp(16px, 4%, 24px) · header 56px
        rail + content = flex-wrap, rail 1 1 280px, content 999 1 560px
        card grids = repeat(auto-fill, minmax(290px, 1fr))
```

## Rules

1. Phone first, with no wasted space. The page title sits 16–24px under the header. App screens have no tall hero, and the desktop has no wide empty margins.
2. Every form works as a plain HTML form. Expanding panels use `<details>`. "Add another vehicle/service" is a submit button.
3. Layout reflows on its own through flex-wrap, auto-fill grids and `clamp()`. Use media queries only where you need them.
4. Header: logo, nav and actions sit on one 56px row. Below about 760px the nav moves to a horizontally scrolling row under it. Signed-in users see an avatar instead of "Sign in".
5. Account pages share one tab row: API keys · Usage · Billing · Your company.
6. Status never relies on colour alone:
   - Verified: solid green with a check.
   - Pending: yellow with a clock.
   - No account: dashed outline.
   - Suspended: solid black.
   - "Details unknown" and empty states always use dashed borders.
7. Errors come in two kinds. A message error shows the server's sentence as it is. A reference error shows the fixed sentence plus the code in monospace. Errors replace the results area, while filters and navigation stay usable.
8. Prices are `priceMinor / 100`, shown as "GHS 1,200". Never invent a price.
9. A new or rotated API key appears once, in the yellow panel, with a Copy button. It is never shown again.
10. Phone numbers are `tel:` links 52px tall. The first one is yellow.
11. Icons use a 24px grid with a 1.75px stroke. They are decorative (`aria-hidden`) and always sit next to a word.
12. Accessibility: use real `<button>`, `<a>`, `<label>`. Use `aria-current` on the active nav item, `role="status"` on notices and `role="alert"` on errors. Text contrast is at least 4.5:1.

## Not designed. Build these from the parts above

- **Services:** reuse the home page service cards and access badges.
- **Usage (`/usage`):** the month as the page title, a total, and a list of endpoints with counts. Use the same loading, empty and error patterns.
- **Sign in / sign up:** one narrow form card (email, password, main button), with an error notice above it.

## Still to fill in

- Plan prices and limits are shown as `[PRICE]` / `[N]`, and plan names are examples. All of these come from the server.
- `[SOURCE_NAME]` and `[REFERENCE_CODE]` are server values.
- On the website, AI search and company listing are marked **Free**. Confirm this.
- Company names, phone numbers and the sample key are made up.

## Suggested build order

1. Tokens and the shared header and footer.
2. Search, which uses almost every part.
3. Company page.
4. API keys.
5. Pricing and billing.
6. Your company.
7. Home, Services, Usage, sign-in and sign-up.
