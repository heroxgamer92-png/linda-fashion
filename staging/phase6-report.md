# PHASE 6 REPORT — SEO, performance, snapshot fallback, operations
Date: 2026-12-08
Owner instruction: start Phase 6.

## 1. Goal
SEO, performance foundations, pause-resilient snapshot fallback, and documented
operations/backup. No content/image/data/schema change; no deployment.

## 2. What was already present (verified, not assumed)
- Per-page unique titles + descriptions (via `PAGES_META` in build.py).
- OG + Twitter card meta, theme-color, favicon set, preloaded fonts (head.html).
- `robots.txt` disallows `/admin/`; admin pages get `noindex,nofollow` (build).
- OG image present (`assets/img/og-card.jpg`).

## 3. What I added / changed
- **Static catalogue snapshot (pause resilience — required):**
  - `tools/export_snapshot.py` — exports the published catalogue (published
    products + variants + approved images only) to `dist/catalog-snapshot.json`
    via the anon key; RLS guarantees no drafts/pending leak.
  - `catalog-store.js` `loadPublic()` now falls back to the snapshot when the
    live DB fetch fails, so a paused DB does not blank the showroom.
  - `build.py` runs the exporter at the end of every build (best-effort).
- **Sitemap generator:** `tools/generate_sitemap.py <domain>` → `dist/sitemap.xml`
  (public pages + published models from the snapshot) + robots Sitemap line.
  Admin routes excluded. Domain is a runtime argument (never hardcoded).
- **Canonical + Organization JSON-LD:** `build.py` now drives
  `<link rel="canonical">` and Organization structured data from a configurable
  `SITE_URL`. Left empty (no canonical emitted) until a real domain exists —
  avoids a fake host. No Product offers/ratings/reviews in structured data.
- **Operations & backup doc:** `docs/ops-and-backup.md` — snapshot export,
  sitemap, canonical, DB+storage backup routine, and a plain disclosure of the
  Supabase free-tier pause/quota limits and the keep-alive caveat.

## 4. Files changed
- `tools/export_snapshot.py` (new), `tools/generate_sitemap.py` (new).
- `tools/build.py` (snapshot export step; SITE_URL; canonical/JSON-LD).
- `partials/head.html` (canonical + JSON-LD tokens).
- `assets/js/catalog-store.js` (snapshot fallback in loadPublic).
- `docs/ops-and-backup.md` (new), `dist/` (rebuilt + snapshot).
- No content, images, data tables, schema, or deployment changed.

## 5. Tests run and real results
- Snapshot exported: **2 products, 9 variants, 41 approved images**; validated
  JSON; confirmed all images `approved` and no drafts/pending leaked.
- `catalog-snapshot.json` served at HTTP 200.
- `node --check catalog-store.js` → OK.
- Rebuilt dist; all key pages HTTP 200 (/, collections, designs, product, admin).
- Sitemap generator produced valid XML (public pages + published models); test
  output removed (regenerated at deploy with the real domain).
- Canonical correctly absent when SITE_URL is empty (no fake host).

## 6. Not measured / not run
- Real-device performance (Lighthouse/mobile) — no headless browser this session.
- Sitemap/canonical against a real domain — pending a purchased domain + deploy.
- Actual pause-resilience under a real Supabase pause — the fallback path is
  implemented and the snapshot is valid; live pause test deferred to Phase 7.

## 7. Risks / open items
- Supabase free-plan pause risk remains mitigated only by the snapshot fallback +
  external backups; keep-alive is not relied upon (per brief G3).
- SITE_URL + sitemap need the real production domain at deploy.
- Performance on real devices still unmeasured (Phase 7).

## 8. Owner action required
- None required to proceed. Phase 6 complete; recommend approving to continue
  to Phase 7 (full regression + release + handover).

## 9. Next phase and what I will not touch
Next: Phase 7 (full regression, device matrix, release checks, owner handover +
Arabic guide). I will not change content, images, data, schema, or deploy
without approval.
