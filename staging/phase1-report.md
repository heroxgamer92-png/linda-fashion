# PHASE 1 REPORT — date: 2026-12-08

## 1. Goal of this phase
Confirm the architecture and content model, complete the bounded reference research, and propose the derived colour tokens — **without any change to the approved identity**.

## 2. Files changed
- **Added:** `docs/research-notes.md` (reference research, 3 adopted + 3 rejected principles).
- **No code, content, data, or deployment changed.** No CSS token applied yet — the derived tokens below are a **proposal awaiting owner approval**.

## 3. Architecture & content model — CONFIRMED (verified, not assumed)
- **Stack:** static site, HTML + CSS + vanilla JS, no framework. Build `tools/build.py` → `dist/`. Self-hosted WOFF2 fonts (Cormorant Garamond + Alexandria) — **matches the brief's font plan already**.
- **Content model:** one product per model (2001, 2002), colour variants, five image slots per colour, season field (winter), status (draft/published/archived), site_settings (WhatsApp, currency, language, messages). Verified in the live DB (Phase 0): 2 products, 9 variants, 41 images, all approved. Schema maps to the brief's model.
- **Data flow:** DB metadata (Supabase) + local image files (`assets/img/products/`) + static catalog fallback (`products.js`) — pause-resilient.
- **Colour tokens today:** the 4 approved brand colours exist as CSS variables (`--ivory #F8F7F4`, `--gold #D4AF7C`, `--plum #2E1A3F`, `--gray #6B6B6B`). **54 hex values are scattered** across the stylesheet (hardcoded `#F8F7F4`, `rgba(46,26,63…)`, gold gradients, etc.) — the derived tokens below centralise these.

## 4. Reference research (docs/research-notes.md)
- Opened: The Row, TOTEME, Leem, Mauzan, Abadia, Mytheresa (2026-12-08). Loro Piana/Max Mara/Bottega/Net-a-Porter **not opened — not observed**.
- **Adopted:** (1) quiet confidence, no promotional noise; (2) minimal collection-tile navigation, season as a filter; (3) garment-first presentation with named-colour swatches + model codes.
- **Rejected:** (1) retail chrome (cart/checkout/sizes/reviews); (2) deep nested menus; (3) discount/urgency badges.
- Layout/motion/touch/perf on real devices: **not measured** this session (no headless browser); deferred to the Phase 2/7 device matrix.

## 5. Derived colour tokens — PROPOSAL (need owner approval, D12)
The 4 approved tokens stay exactly as-is. These 4 are derived to centralise the scattered hex values:

| Token | Hex | Use | Contrast note |
|---|---|---|---|
| `--lf-ink` | `#1F1B24` | Body text | 15.8:1 on ivory — passes AA |
| `--lf-ivory-deep` | `#EFEBE3` | Alternate sections, image mats | Do not put small gray text on it |
| `--lf-line` | `#E3DED4` | Dividers, input borders | Use gold/plum for focus |
| `--lf-gold-text` | `#7A5A2E` | The only gold-family colour allowed for text on ivory | 5.9:1 on ivory — passes AA |

Rules that travel with them: gold covers <3% of any viewport; plum as a large field limited to one section per page + footer; no green/neon/template-gradient/glass-blur.

**Font plan:** already implemented (self-hosted WOFF2 Cormorant Garamond EN display + Alexandria Arabic/UI/body). No change proposed.

## 6. Tests run / measurements
- Capability re-checked; research fetches succeeded for 6/6 opened sites.
- **Not measured:** real-device layout/motion/performance (no headless browser). No visual regression applied (no code change).

## 7. Workspace size now / limit
~148 MB total (was 175 MB after Phase 0 cleanup; limit 128 MB). Remainder is originals + backups (not safe to remove).

## 8. Risks / open items
- Derived tokens **not yet applied** — pending owner approval.
- site_url = `http://localhost:8123` (truthful, sandbox-only) — owner-phone auth still needs a real public host (Cloudflare Pages = leading free option).
- Supabase free-plan pause risk persists (no automatic backups).

## 9. Owner action required
- **Approve or adjust the 4 derived colour tokens** (Section 5). On approval, I apply them centrally (replace scattered hex) without touching the approved brand identity.

## 10. Next phase and what I will not touch
Next: Phase 2 (tokens applied centrally, layout consistency, responsive + accessibility foundations). I will **not** change brand colours, fonts, content, images, data, schema, or deploy anything without approval.
