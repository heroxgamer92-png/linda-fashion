# PHASE 0 REPORT — date: 2026-12-08

**Goal:** Read-only inspection, capability test, baseline, and backup-plan for LINDA FASHION. No code, data, schema, or deployment changed.

## 1. Brief confirmation
Read in full: Definitive Agent Brief v1.0 (26 pages) + Additive Technical & Mobile Supplement (11 pages) = 37 pages. Binding spec adopted. No restart; work proceeds phase by phase with owner gates.

## 2. Capability tests (real results, 2026-12-08)
| Capability | Result |
|---|---|
| Bash / shell | ✔ works |
| Python 3.13 / pip install | ✔ works |
| Git 2.47 | ✔ works (local only, no remote) |
| Internet (HTTPS) | ✔ reachable |
| Node v20 | ✔ available |
| Start local server | ✔ (port 8123 running) |
| Headless browser / Playwright | ✘ not installed → screenshots, mobile emulation, Lighthouse = **not measured** |
| Supabase connector | ✔ works (read-only queries + key management; DB unreachable — project paused) |

## 3. Current architecture and stack (VERIFIED)
- **Static site**, no framework: plain HTML + CSS + vanilla JavaScript. Source in `pages/` + `partials/`; assets in `assets/`.
- **Build/serve:** `tools/build.py` (stdlib only) → `dist/` (82 files, 9.5 MB). Dev server `tools/serve.py` / `python3 -m http.server`.
- **Data layer:** two coexisting layers —
  1. Static catalog `assets/js/data/products.js` (Model 2001, 4 colours, 5 slots/colour; mannequin-front intentionally empty) — serves as pause-resilient fallback.
  2. Supabase Postgres schema in `supabase/migrations/2026_11_24_001_phase2_schema.sql`: `products`, `product_variants`, `variant_images`, `site_settings`, `admin_users` + RLS policies + `is_admin()` (aal2-checked). Rollback file exists (`..._099_phase2_down.sql`).
- **Auth:** Supabase Auth (email+password + TOTP), public sign-up disabled, anon key only in browser bundle.
- **Deployment:** **none live**. Local preview on 8123 only. No domain, no hosting account connected.
- **Git:** local repo, 1 commit (`ba11ac0`, tag `pre-blueprint-baseline`), no remote. 74 working-tree paths differ from baseline (rebuilt dist etc.) — not committed.

## 4. Data-layer inventory (live Supabase)
- Project `linda-fashion` / `kwadbcyzpcmpkisophkg`, eu-central-1, **free plan, status INACTIVE (paused)**.
- DB queries rejected: "Database is possibly not accessible at the moment" → **tables, row counts, policies, storage buckets = UNKNOWN until the project is restored.** Do not assume; report as UNKNOWN.
- Auth config (read OK): `disable_signup=true` (CONFIRMED), email auth on, phone off, TOTP enrol+verify enabled, mailer OTP exp 3600, `site_url` = **dead trycloudflare tunnel** (must be repointed), uri_allow_list still contains dead tunnels + supabase.co.
- API keys: `default` publishable + `default` secret only. **Temporary `lf_deploy_probe` key deleted today** (was created 2026-11-24 for a probe, never used).
- Edge functions: none (empty).

## 5. Baseline evidence (local, 2026-12-08, port 8123)
- 13/13 pages returned HTTP 200 (all public + 4 admin + update-password + 404).
- 0 broken asset references across all pages.
- Console errors / failed requests: **not measured** (no headless browser in this session).
- Screenshots / Lighthouse: **not measured**.

## 6. Hardcoded values found (Phase 0 step 7)
- WhatsApp number `201012452636` hardcoded in: `tools/build.py`, `tools/verify.py`, `assets/js/catalog.js` (`window.LF.WHATSAPP_NUMBER`), and propagated into every built `dist/*.html`.
- Brief I1 forbids hardcoded WhatsApp in code → propose moving to `site_settings` + settings screen (Phase 5). **No change made yet.**
- Prices/season/model data: live in `assets/js/data/products.js` (single source for the static fallback); no scattered price literals elsewhere.

## 7. Workspace size and cleanup proposal (owner approval required)
Total workspace: **~175 MB** (budget 128 MB) — **over by ~47 MB**.
| Folder | Size | Note |
|---|---|---|
| `linda-fashion/` | 93 MB | `.git` 32 MB, `staging/` 36 MB, `dist/` 9.5 MB, `previews/` 4.2 MB |
| `backups/` | 69 MB | phase0 60 MB, phase2 8.7 MB, phase3 32 KB |
| `uploads/` | 14 MB | brief PDFs + owner screenshots (keep) |

**Proposed cleanup (NOT executed — awaiting approval):**
1. `dist/` (9.5 MB) — regenerable build output; safe to delete, rebuild with `tools/build.py`.
2. `previews/site-evidence.html` (4.2 MB) — single evidence dump; can be shrunk or removed after Phase 0 report is accepted.
3. Duplicate copies inside `backups/phase0-.../` of files already present elsewhere (e.g. review HTML duplicated in `staging/` and `backups/`) — de-duplicate, keep one verified copy.
4. Regenerate/dedupe large review HTML in `staging/model-*/review-*.html` if owner confirms.
**Never delete:** source photos, database data, `.git`, latest verified backup (`backups/linda-fashion/*`) without owner approval.

## 8. Backup plan (Phase 0 step 8 — proposed, not executed)
- Code: existing git tag `pre-blueprint-baseline` + fresh archive of `linda-fashion/` (excluding `.git`) → owner-held zip outside Arena (workspace download button / `/download-workspace`).
- Data: DB export is **blocked while the project is paused**; once restored (owner action), export all tables to CSV/JSON outside the workspace.
- Storage: list of bucket objects once storage is reachable.
- Keep-alive: verify whether scheduled requests can prevent Supabase pause — do not rely on it unverified (brief F8/Addendum G3).

## 9. Risks discovered
1. **Supabase project PAUSED (INACTIVE)** — catalogue, auth, storage all offline right now. Highest-priority risk. Restore is an owner action in the Supabase dashboard.
2. **Workspace over budget** (175 MB vs 128 MB) — future writes may drop. Cleanup list above needs owner approval.
3. **site_url points to dead tunnel** — password-reset/invite emails would redirect to a dead URL. Must be repointed to a real URL before any email flow.
4. **No remote git** — the workspace is the only copy unless the owner downloads it.
5. **No headless browser** — visual/mobile/performance claims are limited this session; Phase 2 tests must state "not measured" honestly.
6. **Hardcoded WhatsApp number** in build/verify/catalog + dist — violates brief I1; fix planned for Phase 5.
7. **Free-plan limits:** pause after inactivity, no automatic backups, no image transformations, 1 GB storage / 5 GB egress — all to be disclosed in the final report.

## 10. Owner action required
- Confirm Phase 0 report (approve audit findings).
- Approve or reject the workspace cleanup list (item 7).
- Decide: restore the paused Supabase project (owner dashboard action) so the live data can be inventoried and the admin login gate can run.
- Download a workspace copy to your own device (top safety net).

## 11. Next phase & what I will not touch
Next: Phase 1 (architecture/content-model confirmation + derived tokens proposal) **only after owner approval of this report**. I will not touch existing data, images, DB, schema, or deployment until approved.
