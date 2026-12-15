# Phase 2: Visual system (2026-12-14)

Review page: `dist/styleguide.html` (noindex, not in the sitemap or navigation).
After merge: `https://heroxgamer92-png.github.io/linda-fashion/dist/styleguide.html`.

## What changed on the live pages now (global fixes only)
| Change | Why | Where |
|---|---|---|
| `letter-spacing: 0` on every Arabic element | Tracking breaks Arabic letter joins (plan §7). Three old Arabic tracking rules were removed as dead code. | `style.css` `html[lang="ar"] body *` |
| Focus ring: 2px plum outline + ivory/plum halo (`--focus-ring`) | The 3px gold-deep ring was 3.95:1. Plum is 14.7:1 and reads on both ivory and photos. | `:focus-visible` |
| `.btn` min-height 44px (`--tap`) | Tap-target rule from Addendum D | `.btn` |

Everything else is **new and opt-in**. That covers the tokens (`--fs-*`, `--lh-*`, `--space-section`,
`--content-max`, `--gutter`, `--tap`, `--swatch`) and the components (`.t-*`, `.kicker`, `.section-header`,
`.btn-primary/.btn-secondary/.btn-text`, `.label-chip`, `.swatch`, `.dcard`, `.thumbs`, `.field-v2`,
`.form-success`, `.wa-note`, `.sheet`). Pages adopt them in Phases 3–4, one page at a time, each with a
visual diff.

## Visual diff against the pre-Phase-2 baseline
`node tests/visual-diff.js compare <baseline> <out>`: 10 pages × AR/EN × 390/1440 (40 shots), database blocked,
reduced motion.
- **English: 0 changes on all 20 shots.**
- Arabic: 13 shots changed by 0.18–1.33 %. Page heights did not change, so there is no layout shift. I checked the
  diffs side by side. The only changes are removed tracking on Arabic labels, chips, buttons and kickers.
- The focus ring does not appear in static screenshots. The e2e keyboard tests still pass.

## Contrast (computed from the `:root` tokens by `tests/unit/contrast.test.js`)
| Pair | Ratio | Use |
|---|---|---|
| plum on ivory | 14.68 | headings, secondary button, focus ring |
| ink on ivory | 15.80 | body text |
| gray on ivory / cream | 4.97 / 5.19 | captions (≥ 14px only) |
| gold-text on ivory | 5.89 | the only gold allowed for text |
| ivory on plum | 14.68 | proposed primary button label |
| champagne on plum | 12.35 | display text on plum |
| on-gold on gold | 6.73 | label on today's gold buttons |
| gold-deep on ivory | 3.95 | non-text only (swatch ring, thumb border) |
| gold on ivory | **1.92** | decoration only; the test asserts it fails as text |

## Arabic type rules (tested)
`tests/e2e/arabic-type.test.js` checks the 10 pages in Arabic: no element with Arabic text has letter-spacing,
and Arabic h1–h3 have line-height ≥ 1.45. A deliberately broken rule makes 8 of the 10 pages fail, so the test does catch it.

## Breakpoints
Mobile-first `min-width` 480/768/1024/1280. The new components use them already. The existing page CSS is mostly
`max-width` (desktop-first). Each block is rewritten when its page is rebuilt in Phases 3–4, not in one global pass,
so every rewrite gets its own visual diff.

## Needs the owner
- **Button hierarchy.** Proposed: primary = solid plum, secondary = plum outline, gold for detail only.
  Today the main buttons are gold gradients. Nothing on the live pages changes until the owner approves.
