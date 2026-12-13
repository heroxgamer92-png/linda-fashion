# CLAUDE.md — LINDA FASHION website

Read this first in every session, then `PROJECT_STATE.md` and the brief in `docs/`.
Last full review: 2026-12-12. Phase 9 fixes landed 2026-12-13 (see §4.2 status column and CHANGELOG).

---

## 1. What this project is

A bilingual (AR/EN, RTL/LTR) **catalogue and showroom** for LINDA FASHION — GULF ABAYAS, an Egyptian
manufacturer of modest Gulf-style abayas. Audience: **wholesale** traders and shop owners.
**No cart, no checkout, no online payment, no visitor accounts** — every inquiry goes to WhatsApp.
The owner runs everything from a private admin area (email + password + TOTP).

Binding spec: `docs/Linda_Fashion_Definitive_Agent_Brief_Enhanced_*.pdf`
(26-page brief v1.0 + 11-page "Technical & Mobile Addendum" v1.1; where they conflict, the addendum wins).
Extract it with `pdftotext -layout docs/Linda*.pdf out.txt`.

### Stack (verified)
- **Static site, no framework, no npm.** Plain HTML + CSS + vanilla JS.
- Source: `pages/*.html` (page bodies) + `partials/` (head/header/footer/admin sidebar) + `assets/`.
- Build: `python3 tools/build.py` (stdlib only) → `dist/` (committed; deploy this folder).
- Data: **Supabase free plan**, project ref `kwadbcyzpcmpkisophkg` (eu-central-1). Browser talks to it with
  a hand-written client (`assets/js/supabase-client.js`) using only the **publishable anon key**. RLS decides access.
- Product images today are **local files** in `assets/img/products/` (41 files); `storage.objects` is empty.
  New uploads from the admin go to Storage buckets `catalog-private` → `catalog-public` on publish.
- Fonts self-hosted WOFF2 (Alexandria, Cormorant Garamond). No CDN, no analytics.

### File map
| Path | Purpose |
|---|---|
| `pages/` | 13 page bodies: home, collections, designs, product, wholesale, about, contact, 404, update-password, admin-login/dashboard/product-editor/settings |
| `partials/head.html` | `<head>`, pre-paint lang/dir script, `{{TITLE}} {{DESC}} {{ROOT}} {{ROBOTS}} {{CANONICAL}} {{ORG_JSONLD}}` tokens |
| `assets/css/style.css` | Whole design system (tokens `--lf-*`, `--dur-*`) |
| `assets/js/i18n.js` | EN/AR dictionaries, `lfT()`, language switch (localStorage `lf-lang`) |
| `assets/js/catalog.js` | `window.LF` helpers (price format, names, wa links) — has a hardcoded fallback WhatsApp number |
| `assets/js/catalog-store.js` | Loads settings + published catalogue from Supabase; falls back to `dist/catalog-snapshot.json` |
| `assets/js/main.js` | Nav, reveal, hero particles/parallax, product cards + rotation, designs filters, product page, WA forms |
| `assets/js/supabase-client.js` | Auth (password, refresh, TOTP), REST, Storage, signed URLs |
| `assets/js/admin-*.js` | Admin guard + modals (`admin-common`), login, dashboard, editor, settings |
| `assets/js/preview.js` | Owner preview of drafts (`product.html?lf_preview=1&preview=<slug>`) |
| `assets/js/data/products.js` | **Dead file** — not loaded by any page (old static catalogue) |
| `tools/build.py` | Builder. `WHATSAPP_NUMBER`, `SITE_URL` constants. Runs `export_snapshot.py` at the end |
| `tools/export_snapshot.py` | Anon-key REST export of published catalogue → snapshot JSON |
| `tools/build_snapshot_db.py` | Same snapshot from hard-coded rows (used when REST was unreachable, 2026-12-12) |
| `tools/generate_sitemap.py <domain>` | `dist/sitemap.xml` + robots line |
| `tools/verify.py` | Playwright checks (needs live Supabase) |
| `supabase/migrations/` | Phase-2 schema (+down), Phase-5 `is_admin()` aal2 fix |
| `staging/` | Phase reports 0–7, owner decisions, Arabic owner guide, media manifest, image work-in-progress + backups (22 MB) |
| `docs/` | Brief PDF, research notes, security-test log, ops/backup doc |

### Data model (live DB, as built — differs from the brief's proposal)
`products` (slug, model_number, season winter|summer, name/description _en/_ar, price_piece_egp, bundle_qty,
bundle_price_egp, bundle_regular_price_egp, generated bundle_saving_egp, minimum_order_note_en/_ar,
status draft|published|archived, sort_order) → `product_variants` (color names, color_slug, swatch_hex,
swatch_gradient, is_available) → `variant_images` (slot model_front|model_back|mannequin_front|mannequin_back|isolated,
storage_path, alt_en/_ar, review_status pending|approved). Plus `site_settings` (key/value, **all publicly readable**)
and `admin_allowlist` (by **email**, not user_id). `is_admin()` = email in allowlist **AND jwt aal = aal2**.

Live content: Model 2001 (4 colours, 16 images, no mannequin_front) and Model 2002 (5 colours, 25 images), both winter,
published; prices 1200 / 4×4500 and 1100 / 4×4200 EGP (match brief F5).

---

## 2. Commands

```bash
python3 tools/build.py                       # rebuild dist/ (also tries to refresh the snapshot)
python3 -m http.server 8123 --directory dist # local preview
python3 tools/export_snapshot.py dist/catalog-snapshot.json   # needs network access to *.supabase.co
python3 tools/generate_sitemap.py <domain>   # only once a real domain exists
for f in assets/js/*.js; do node --check "$f"; done            # syntax check
sha256sum -c staging/media-manifest.sha256   # media integrity (45 entries, all OK on 2026-12-12)
```
Playwright + Chromium are pre-installed in cloud sessions (`require('playwright')`), so screenshots,
viewport tests and console checks **are possible now** (earlier sessions could not).
Supabase was reachable from the cloud session on 2026-12-13 (it was blocked on 2026-12-12). To test the pause
fallback, block it in Playwright with `page.route('**/*.supabase.co/**', r => r.abort())`.

**Offline builds:** `build.py` exports the snapshot to a temp file and keeps the previous
`catalog-snapshot.json` if the export fails (fixed 2026-12-13). A build with network access refreshes it from the
live DB — commit that change only when the data really changed (`generated_at` alone is noise).

---

## 3. Hard rules (from the brief, Part I + Addendum H)

- Keep the stack. No framework, npm, CSS framework or animation library unless the owner approves.
- Never invent business facts (address, certifications, capacity, reviews, stock, minimum quantities, fabric details).
- Never fabricate garment details or back views; never alter the Model 2002 construction.
- No secrets in the repo or browser bundle. Only the anon key. Never ask for passwords.
- No paid service, domain purchase, public deploy or Supabase setting change without explicit owner approval.
- No destructive change (delete, schema drop, image replacement) without a verified backup + owner approval.
- Never claim a test passed unless you ran it. Write "not run" / "not measured".
- Edit `pages/`, `partials/`, `assets/` — **never hand-edit `dist/`**; rebuild instead and commit both.
- Keep `PROJECT_STATE.md` and `CHANGELOG.md` updated at the end of each phase. Commit + tag per phase.
- Ask the owner one question at a time, with a recommended default. The owner writes in Egyptian Arabic.

---

## 4. Review findings (2026-12-12)

### 4.1 Migration completeness
- All source, build output, migrations, tools, reports, product images and staging work came across.
  `dist/` is in sync with the sources (fresh build = identical). All JS passes `node --check`.
  Media manifest: 45/45 checksums OK. All 41 snapshot image paths exist.
- **Not in the repo** (lived only in the old LM Arena workspace): `backups/` (phase0/2/3, ~69 MB), `uploads/`
  (owner screenshots, the original factory/phone photos, the earlier "Implementation Blueprint" PDF
  `٢٠٢٦١١٢٤٠١٤٧_١٣٩٣٠.pdf`), `previews/`. Ask the owner whether they hold a copy, especially the original photos.
- `PROJECT_STATE.md` is stale and self-contradicting ("no remote", "Phase 0 awaiting approval", backups path).
  `README.md` still describes "Phase 1, empty catalogue, no backend". `CHANGELOG.md` lacks the 2026-12-12 commit.
  `staging/phase0-report.md` wrongly says the schema has `admin_users` and an aal2-checked `is_admin()`.

### 4.2 Bugs (verified in code; ★ = also reproduced in a headless browser)
**Status 2026-12-13:** items 1–8, 10 and 11 are **fixed** (Phase 9). Item 9 (snapshot/sitemap staleness) is
deferred to Phase 14; absolute `og:image` to Phase 10. Two more critical bugs were found and fixed while testing:
the admin dashboard list never rendered (`void lang` ReferenceError), and **every admin write went out as a GET**
because `rest()` took the options object as the query string — the admin had never written to the DB.
`listFactors()` also used a non-SDK endpoint; it now reads `user.factors` from `GET /auth/v1/user`.

1. **Owner lock-out (critical).** `is_admin()` requires aal2, but login treats TOTP as optional and TOTP enrolment
   lives in Settings behind `requireAdmin()`. An owner with no enrolled factor gets "not authorized" and can never
   reach enrolment. The Settings "remove 2FA" button also locks the owner out on the next sign-in.
   (`admin-login.js` `proceedAfterPassword/finishSignIn`, `admin-settings.js`, migration `2026_12_08_001`.)
2. ★ **WhatsApp disappears when the DB is unreachable (critical).** `fetchSettings()` failure sets
   `LF_WA_ENABLED=false` and hides every WhatsApp button, including the floating one — exactly when the snapshot
   fallback is serving the catalogue. The snapshot carries no settings. (`catalog-store.js`.)
3. **Late data is dropped.** `main.js` boots pages after a 6 s fallback with `LINDA_CATALOG_OK=false`, but requests
   time out after 15 s (settings + products run one after the other, up to 30 s). A slow response, or the snapshot
   fallback after a slow failure, arrives after `dataBooted=true` and is ignored → permanent error state.
4. ★ **Sitemap product URLs are broken.** `generate_sitemap.py` emits `product.html?slug=…`; the product page reads
   `?id=` → the empty template appears (title "LINDA FASHION").
5. **Hero particles never resume.** `pause/resume` check an unused `raf` variable (always null): after the hero
   leaves the viewport or the tab is hidden once, particles stay paused forever. (`main.js` `initHeroParticles`.)
6. **Offline build deletes the snapshot** (see §2). The comment "offline builds keep the old snapshot" is false.
7. **Publish flow gaps** (`admin-editor.js`, `admin-dashboard.js`): no check for ≥1 colour and ≥1 approved image
   (brief G3); status flips to `published` *before* files move to the public bucket and a failed move is only
   logged (not atomic, brief Addendum F3); unpublish has no try/catch; delete is allowed while published (brief
   says block).
8. **Approved image still in the private bucket on a public page** → `assetUrl()` returns `{privatePath}`, and
   `productCardHTML` writes `src="[object Object]"` (falls back to the "missing" panel). Happens in the publish gap
   above or when `syncBuckets` fails.
9. **The snapshot and sitemap go stale.** They are only regenerated by a manual build; publishing from the admin
   does not refresh them (brief F8 says export at publish time).
10. **Password-reset redirect** uses `location.origin + '/update-password.html'` → breaks if hosted under a sub-path
    (e.g. GitHub Pages project site). Supabase `site_url` is `http://localhost:8123`, so reset emails cannot work for
    the owner until a real host exists.
11. Minor: modal Escape listeners leak when closed by button; DB strings (design code, colour id/hex, collection
    name, image src) are put into `innerHTML` without escaping (admin-only data, but escape anyway);
    the default inquiry messages and `default_language` in `site_settings` are never used by the public site;
    `og:image` is relative; the floating WA button's aria-label is "WhatsApp" in both languages and also shows on
    `update-password.html`; the reveal fallback timer reveals everything after 700 ms, which cancels the reveal effect.

### 4.3 Security / schema gaps against the brief
- Admin identity is the JWT **email**, not a stable `user_id` (brief G1.3). Acceptable short-term, but document or migrate.
- `site_settings` public policy is `USING (true)` — no `is_public` allowlist (Addendum F5). Fine only while no private keys exist.
- No `draft` image state and no `source_kind` (original/retouched/generated) column; no `wholesale_only` flag or
  numeric `min_qty`; no `updated_at` triggers on variants/images; no composite index (status, season, sort_order).
- Security tests: only S10 run (passed); S8 fixed; S2/S4/S5 checked in code/policies only; S1, S3, S6, S7, S9, S11, S12 **not run**.

### 4.4 Brief vs implementation
**Done:** static stack kept; tokens incl. derived colours (D1); self-hosted fonts; bilingual RTL/LTR; mobile menu
with focus trap/Escape/return focus; 44 px tap targets; reduced-motion global switch; motion duration tokens; hero
particles + parallax (E2, with bug 5); season as a data field + season filter on Designs; one product → colour
variants → 5 slots; pending images hidden publicly (RLS + UI); owner admin with password + TOTP, allowlist,
RLS on all tables, private/public buckets with 5 MB + MIME limits; editor with season required, computed savings,
client downscale to WebP, pending-by-default uploads, approve, preview, publish/unpublish/archive/typed delete;
settings screen (WhatsApp, messages, domain, email) with empty-WA hiding; snapshot fallback; sitemap/canonical
tooling driven by `SITE_URL`; robots + admin noindex; research notes; security log; ops/backup doc; media manifest;
tags `pre-blueprint-baseline`, `v0.1.0`; Arabic owner guide.

**Missing / partial:**
- Product cards: auto-rotation has **no visible pause control** and is not gated on being in the viewport (D4, Addendum D6, WCAG 2.2.2).
- Product gallery: no swipe, no keyboard arrows, no "1 of 5" counter; no preload of next image (D4, Addendum C1/D4).
- No sticky "Ask about this model" CTA on mobile product page (Addendum C1, optional).
- Responsive images: no derivatives (480/768/1080/1600 WebP + JPEG), no `srcset/sizes`, no width/height (F4).
- Localisation: no `/ar/` `/en/` URLs, no hreflang (F6, owner decision D2); default language hard-coded EN.
- Collections page groups by a `collection` field that is always empty (one "—" group) instead of Winter/Summer
  landings with campaign images (D4). Home Summer tile is shown with "no designs yet" (D4/D6 say hide empty seasons).
- Copy that may break "no invented claims": "Flexible minimum order quantities" (home, wholesale, about, meta
  description, Model 2001 `minimum_order_note`) vs D7 default "none displayed"; Model 2001/2002 descriptions name
  fabrics ("leather-look", "digital-print crepe") although the brief lists no construction text for 2001;
  Model 2001 colour "Original" has no Arabic name. All need owner confirmation.
- Model 2002 `mannequin_front` ×5 still had the cancelled gold buttons per `staging/model-2002/STATUS.md` — verify the live files.
- Testing: no unit tests (pricing/bundle/slot logic), no device-matrix screenshots, no Lighthouse/axe, no LCP/CLS/INP numbers.
- Ops: no DB backup actually taken outside the workspace, no restore rehearsal, keep-alive not evaluated, **no deploy**.
- Owner decisions D1–D12 mostly open (see `PROJECT_STATE.md` / brief Section 10).

---

## 5. Plan for the remaining work

Each phase: branch commit(s), rebuild `dist/`, run checks, update `PROJECT_STATE.md` + `CHANGELOG.md`, tag.
Stop only for owner-only decisions, credentials, cost, destructive or schema changes (Addendum H).

### Phase 8 — Housekeeping (no behaviour change)
- Refresh `PROJECT_STATE.md` (real state, GitHub remote, cloud environment, what was lost from Arena).
- Update `README.md` to describe the current live-catalogue product; add 2026-12-12 to `CHANGELOG.md`;
  correct `staging/phase0-report.md` schema statement (note, don't rewrite history).
- Ask the owner: do they hold the Arena `backups/` and `uploads/` (original photos)? Where to keep originals?
- Ask the owner to allow `kwadbcyzpcmpkisophkg.supabase.co` in this environment's network settings (needed for Phases 9–12).

### Phase 9 — Critical fixes (code only, no schema change)
1. MFA lock-out: when a signed-in allowlisted user has no verified factor, show a **mandatory TOTP enrolment step on
   the login page** (aal1 is enough to enrol), then challenge/verify → aal2 → dashboard. Remove or guard "remove 2FA"
   (never allow removing the last factor). Show the QR (`totp.qr_code`) as well as the secret.
2. WhatsApp under DB failure: write public settings into the snapshot (`settings` key) and use them in the fallback;
   if neither is available, keep the build-time number instead of hiding the buttons.
3. Boot timing: let `lf:catalog` re-render after the 6 s fallback (or raise the fallback above the request
   timeout); fetch settings and products in parallel; shorter timeout for the public path.
4. Sitemap: use `product.html?id=<slug>` (or accept `slug` on the product page too).
5. Particles: fix pause/resume (`is-paused` toggle without the `raf` guard).
6. Build: keep the previous snapshot when the export fails (copy before `rmtree`, or export to a temp file).
7. Publish: validate ≥1 colour + ≥1 approved image; move files first, then flip status; roll back to draft and
   show an error if any move fails; try/catch on unpublish; block delete while published.
8. Public render: skip images whose path is still `{privatePath}` instead of writing `[object Object]`.
9. Escape DB strings in `innerHTML`; remove modal key listeners on close; localise the WA aria-label;
   use `default_language` and the default inquiry messages from settings.
- Tests: Playwright smoke run of every page (390 px + 1440 px, AR + EN), with Supabase blocked (snapshot path) and,
  once allowed, live; record results.

### Phase 10 — Brief features still missing (frontend)
- Card rotation: in-viewport gating via IntersectionObserver + visible pause/resume button per card.
- Product gallery: swipe (pointer events, keep vertical scroll), arrow keys, "n / 5" counter, 300 ms cross-fade
  with decode-before-swap, preload next image only.
- Optional mobile sticky "Ask about this model" CTA that replaces the floating WA button on product pages.
- Collections page → two season landings (Winter/Summer) driven by `season`; hide empty seasons on Home and Collections.
- Responsive images: offline script (Pillow) to make 4:5 WebP 480/768/1080/1600 + JPEG 768/1080 for the 41 images;
  `srcset/sizes`, width/height, `fetchpriority` on the hero only. Measure byte savings. No re-crop of garments.
- `og:image` absolute when `SITE_URL` is set; Organization JSON-LD logo.

### Phase 11 — Schema & security hardening (needs owner approval + backup first)
- Take and store a DB backup (schema + data) outside the repo; record row counts.
- Idempotent migration: `site_settings.is_public` + tightened public policy; `updated_at` triggers for variants/images;
  composite indexes; optional `source_kind` and `draft` image state; decide email vs `user_id` allowlist.
- Publish/unpublish as one admin-checked RPC (status + image metadata in one transaction).
- Review `is_admin()` grants and owner; storage policy for direct-URL and list access.
- Run S1–S12 (S1/S3/S9 with the owner's own session; S6/S7/S11 with anon REST calls) and log evidence in
  `docs/security-test-log.md`.

### Phase 12 — Content truth & owner decisions
- One question at a time: D1 wording, D2 default language/URL scheme, D3 digits, D6 WhatsApp final link,
  D7 minimum quantities (remove "flexible minimums" unless confirmed), product descriptions/fabric text,
  Arabic name for "Original", D8 back views, D11 analytics. Apply answers through the admin or i18n, not hard-coding.
- If D2 = `/ar/` + `/en/` URLs: extend `build.py` to emit both trees with hreflang + x-default.

### Phase 13 — QA & performance
- Device matrix (360, 390, 430, 768, 1024, 1440; AR + EN) screenshots; overflow/overlap checks; 200 % zoom;
  reduced-motion run; keyboard-only path; axe scan; Lighthouse mobile (lab numbers, labelled as lab).
- Unit tests (node, no deps) for price formatting, bundle saving, slot visibility/pending rules.
- Update `tools/verify.py` to the current flows. Fix what the runs find.

### Phase 14 — Release (owner approval required)
- Owner picks the host (Cloudflare Pages or GitHub Pages, free) and the domain, or a free sub-domain.
- Set `SITE_URL`, Supabase `site_url` + redirect allow-list, generate sitemap; a GitHub Action that rebuilds
  `dist/` + snapshot on a schedule / on demand (fixes snapshot staleness).
- Deploy, smoke-test on a real phone, owner completes the admin walkthrough + password reset.
- Final backup, tag `v1.0.0`, update the Arabic owner guide with the real URL and recovery steps.
