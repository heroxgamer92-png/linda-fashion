# Phase 4 — Catalogue and design page (2026-12-15)

Plan: `docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf` §8 phase 4, CS-05/07/08/12/13. One commit per item.
Owner approves the cards and the design page (brief gate: protect records and photos).

| Commit | Item | What changed |
|---|---|---|
| `552428a` | CS-07 card | Nothing on the photo (arrows, dots, pause, season and wholesale pills moved or removed); the photo links to the design. Under it: 24 px named swatches with 44 px targets, the colour name, a visible 44 px pause (WCAG 2.2.2). Season as small text beside the code. Bundle as a plain line. |
| `26a6f38` | CS-08 + CS-05 + D-07 design page | Name and price straight under the 4:5 photo; thumbnails of the real views only, with plain names; plain bundle line `4 pieces · EGP 4,200 (EGP 1,050 each)` (no strike-through, no "save" badge); "Back view on request" tile with a WhatsApp ask when a colour has no back view; sticky phone bar only after the price and the main button scroll away; breadcrumb names the design. |
| `4a1f6ff` | CS-12 filters | Toolbar only above 8 designs (today: 2, so the page shows them whole, and the one-season bar is hidden). Above 8: inline on computers; on phones Filter (n) / Sort open a native modal dialog with Reset and "Show N designs", applied only on Apply. Filters kept in the URL. |
| `eef4c54` | CS-13 images | `tools/make_derivatives.py` → `<view>-480/-768(/-1080).webp` next to the 41 untouched masters; `srcset/sizes` on cards, gallery, thumbnails, chapters, inquiry picker and hero. |

## Measurements (lab, not field)
- Design page at 390×844: title and price in the first view and uncovered (test). CLS 0.021 (target ≤ 0.1; was 0.001–0.009
  before, the small shift is the inquiry row settling below the fold).
- Throttled run (6.4 Mbps, 150 ms, CPU ×4, Chromium, snapshot path): LCP home 1.27 s, designs 2.75 s, design page 3.1–3.6 s; CLS 0–0.021.
- Image bytes per page (same pages, before → after): computer −72 to −81 %, 2× phone −45 to −59 %; 3× phones still load the 928 px
  masters (no larger master exists). Repository +~4 MB of WebP.
- Masters: `sha256sum -c staging/media-manifest.sha256` → 41/41 OK after the derivatives were made.
- Lighthouse, real phone: not run.

## Tests (2026-12-15, Supabase mocked)
Unit 38/38, browser 91/91. New: `tests/e2e/cards.test.js`, `design-page.test.js`, `filters.test.js`; unit tests for
`LF.bundleLine` and `LF.srcset` (also checks every snapshot photo has its derivatives).

## Deviations from the plan (and why)
- JPEG derivatives not made: every browser the site supports decodes WebP; the master JPEG stays the `src` fallback and the largest candidate.
- Admin 800 px upload derivative (CS-13 "admin-editor.js") not done: uploads go to Supabase storage; left for Phase 6/7.
- CS-05 database part (owner classifies the 41 images, undocumented back views set to pending — D-02 option C) needs a DB
  change and owner approval → Phase 6. The public tile is ready: it appears automatically when a colour loses its back views.

## Owner items
- Colour "Original" (Model 2001): owner gave the Arabic name **جملي** on 2026-12-15. It lives in the live database, so it is
  entered by the owner in Admin → design 2001 → colour → Arabic name (Claude does not write to the DB without approval).
- DB descriptions still name fabrics (D-06 question open).
