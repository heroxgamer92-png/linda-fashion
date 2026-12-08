# LINDA FASHION — CHANGELOG

_One line per change. Phase, date, what changed, tag. Secrets are never recorded._

## 2026-12-08 — Phase 0 (audit only, no project changes)
- Read the Definitive Agent Brief (v1.0 + Additive Technical & Mobile Supplement) in full (37 pages).
- Capability tests: bash ✔, python3 ✔, git ✔, internet ✔, pip ✔, node ✔; **no headless browser / Playwright → screenshots & Lighthouse not measurable this session**.
- Workspace measured: ~176 MB total (uploads 14 MB, backups 69 MB, linda-fashion 93 MB).
- Verified stack: vanilla HTML/CSS/JS static site + Supabase (free) + local git (no remote); migrations exist for phase-2 schema.
- Verified Supabase `linda-fashion` project was **INACTIVE (paused)**; DB queries rejected at that time.
- Local baseline on :8123: 13/13 pages 200, 0 broken refs.
- Security cleanup: deleted temporary probe API key `lf_deploy_probe` (created 2026-11-24, unused).
- Created `PROJECT_STATE.md` and this `CHANGELOG.md` (brief-mandated Phase 0 step 2).
- Phase 0 report written to `staging/phase0-report.md`; **owner approved the report 2026-12-08**.

## 2026-12-08 — Phase 0 cleanup + Supabase restore (owner-approved)
- Owner asked about workspace-limit harm (answer: files may not persist — earlier session lost 182 files) and approved the cleanup list.
- Cleanup executed: deleted `dist/` (9.5 MB, regenerable via `tools/build.py`), `previews/site-evidence.html` (4.2 MB, superseded by report), and generated `staging/*/review-*.html` + `staging/model-2002/backup-review-sheets/` (~14 MB). **All 109 original staging images and all backups kept.** Workspace: 176 MB → **148 MB** (limit 128 MB; remainder is backups 69 MB + originals, not safe to remove).
- **Supabase project restored** (owner instruction): all services back to ACTIVE_HEALTHY (auth/db/storage/rest).
- Live DB inventory completed (previously blocked by pause):
  - `products` 2 rows (2001/2002, winter, published, prices/bundles/savings match brief F5 exactly).
  - `product_variants` 9 rows (4 + 5 colours); `variant_images` 41 rows, all `approved`; slots match brief (2001: 16 w/o mannequin_front; 2002: 25 complete).
  - `site_settings` 8 rows (whatsapp set, currency EGP, default_language en, AR/EN inquiry messages, domain/contact_email empty).
  - `admin_allowlist` 1 row (owner).
  - RLS enabled on all 5 tables; 8 policies correct; admin_allowlist has no public policy.
  - Table mapping vs brief: `admin_allowlist` ≠ `admin_users`; `site_settings` lacks `is_public` column.
  - **Images are local files, not in Supabase storage** (`storage.objects` empty); all 41 referenced files exist in `assets/img/products/` (7.6 MB).
- No code, schema, data, or deployment changed during this restore/inventory.
