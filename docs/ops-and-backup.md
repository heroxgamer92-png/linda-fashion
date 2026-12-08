# LINDA FASHION — Operations & Backup (Phase 6)

## 1. Static catalogue snapshot (pause resilience)
- **Why:** Supabase Free pauses after ~1 week of inactivity and has no automatic
  backups. A paused DB must not blank the public showroom.
- **What:** At build/publish time, `tools/export_snapshot.py` exports the
  **published** catalogue (published products + variants + **approved** images
  only) to `dist/catalog-snapshot.json`.
- **Security:** Uses only the publishable anon key. Postgres RLS guarantees anon
  sees published products and approved images only — no drafts, pending images,
  or private paths can leak into the snapshot.
- **Fallback:** `catalog-store.js` `loadPublic()` falls back to this snapshot
  when the live DB fetch fails, so the showroom keeps working during a pause.
- **Regenerate:** `python3 tools/export_snapshot.py` (also runs automatically at
  the end of `python3 tools/build.py`, best-effort).

## 2. Sitemap & robots
- `tools/generate_sitemap.py <domain>` writes `dist/sitemap.xml` from the public
  page set + published models (from the snapshot) and adds a `Sitemap:` line to
  `robots.txt`.
- Admin routes are excluded from the sitemap and carry `noindex` (via the build).
- Run at deploy time with the real domain. The domain is a runtime argument —
  never hardcoded.

## 3. Canonical & structured data
- `SITE_URL` in `tools/build.py` drives the `<link rel="canonical">` and the
  Organization JSON-LD. Left empty until a real domain exists — when empty, no
  absolute canonical/url is emitted (no fake host).
- No Product offers, ratings, or reviews in structured data (per brief).

## 4. Database + storage backup routine (free tier has none)
The free plan has **no automatic backups**. Run these before every phase and
weekly; store output **outside** the workspace:
- **Schema + data:** `pg_dump` the Supabase DB (or use the Supabase SQL editor
  `pg_dump` equivalent) → save the SQL file to an external location.
- **Storage objects:** list `storage.objects` and export any files.
- **Snapshot:** `python3 tools/export_snapshot.py` → keep the JSON.
- Workspace-local backups already exist under `/home/user/backups/linda-fashion/`
  (phase0/phase2/phase3) — keep them; never delete without owner approval.

## 5. Keep-alive / pause reality (plain disclosure)
- Do **not** rely on a scheduled keep-alive request to defeat Supabase's
  inactivity pause unless the provider explicitly permits and the behavior is
  verified (brief G3). The reliable protections are the **static snapshot
  fallback** + **external backups**.
- Supabase Free limits: 500 MB DB, 1 GB storage, 5 GB egress, 50k MAU, up to
  2 active projects, paused after ~1 week inactivity, no image transformations,
  50 MB max upload. Pro is $25/month (adds 7-day backups) — **not approved**.

## 6. Verify commands (run before release)
- `python3 tools/build.py` → builds dist + snapshot.
- `python3 tools/export_snapshot.py` → refresh snapshot.
- `python3 tools/generate_sitemap.py <real-domain>` → sitemap + robots.
- Rebuild + check pages return 200.
