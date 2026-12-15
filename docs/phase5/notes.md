# Phase 5 — Motion (2026-12-15)

Plan: `docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf` §10 (motion table) and CS-18. One commit per family.
Rule kept: transform and opacity only; every movement stops under `prefers-reduced-motion`.

| Commit | Family | Before → after |
|---|---|---|
| `e362da1` | Tokens, reveal, hero | New `--dur-reveal: .6s`, `--dur-hero: .8s`. Scroll reveal rises 12 → 16 px; home hero copy 14 → 16 px over 800 ms. |
| `ad61da5` | Dead code | Hero particles and the old hero parallax removed (about 5 KB CSS, 75 lines JS). They targeted the `.hero` markup that Phase 3 replaced, so they never ran. Measured cost before removal: none (nothing to run). |
| `774955e` | Parallax | Moved to the Collections season-chapter photos: 8 px each way (16 px total), photo scaled 1.05 so no edge shows. Off under 768 px, for touch, reduced motion and Save-Data. One passive rAF handler. |
| `02f215f` | Card hover | Design, season and collection cards lift and shade in 200 ms (was 300 ms); gold title line 200 ms (was 500 ms). Season/collection photo zoom 1.04 → 1.03. |
| `ce340e2` | Swatches | Design-page swatches 150 ms (was 300 ms), hover 1.09 → 1.06, selected 1.1 → 1.06. Card swatch rings 150 ms. |
| `a6e46ed` | Season switch | Designs grid cross-fades on Winter/Summer: 150 ms out, swap, 150 ms in. Immediate with reduced motion. |
| `a4a4c50` | Stagger | Blocks that appear together arrive 120 ms apart (was 80 ms), at most 4 steps. |
| `0554b29` | Card rotation | One colour every 4.5 s (was 3.5 s; plan: at least 4 s). Header condense checked: already 200 ms, unchanged. |
| `3e01d04` | (found while measuring) | Collections loading skeleton fills the screen so the footer no longer jumps on phones. |

## Measurements (lab, Chromium, snapshot path; not field data)
Throttled phone run (390×844, 6.4 Mbps, 150 ms, CPU ×4), main before Phase 5 → after:

| Page | LCP before | LCP after | CLS before | CLS after |
|---|---|---|---|---|
| Home | 1.26–1.28 s | 1.20–1.35 s | 0 | 0 |
| Collections | 3.32 s | 3.25–3.37 s | **0.092** | **0** |
| Designs | 2.74–2.76 s | 2.70–2.76 s | 0 | 0 |
| Design 2002 | 3.52–3.62 s | 3.54–3.58 s | 0.021 | 0.021 |
| Design 2001 | 3.16–3.17 s | 3.11–3.16 s | 0.021 | 0.021 |

- Blocking time (long tasks over 50 ms) varies run to run from 0 to about 170 ms on both versions; no change attributable to Phase 5.
- Desktop Collections scroll with the new parallax, CPU ×4, 3 s: 183 frames, median 16.7 ms, 95th percentile 16.8 ms,
  0 ms of long tasks (same as before).
- Reduced-motion sweep, 8 public pages × 390 px and 1440 px: no running animation, every revealed block visible,
  no parallax transform.
- Real phone, Lighthouse: not run.

## Tests (2026-12-15, Supabase mocked)
Unit 38/38, browser 105/105 (full run before the docs commit). New `tests/e2e/motion.test.js` (8): token values,
reduced motion, parallax on/off, hover timing and zoom limit, swatch timing and scale, season cross-fade, stagger.
`cards.test.js` checks the 4.5 s rotation.

## Owner review
A short sample is needed before this phase is called done: the Home page and Collections on a phone and a computer.
