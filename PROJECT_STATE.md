# LINDA FASHION — PROJECT STATE

_Agent-maintained continuity file. Update before ending every turn. Read this first after any context loss or new session._

## Last updated
- 2026-12-08 — Phase 0 audit completed (read-only). See `staging/phase0-report.md` and CHANGELOG.

## Phase map (brief numbering is authoritative)
| Brief phase | Scope | Status |
|---|---|---|
| 0 | Inspect, back up, baseline, capability tests, workspace plan | **DONE (audit only)** — awaiting owner approval of report + cleanup list |
| 1 | Architecture/content model confirmation; derived tokens proposal | Not started |
| 2 | Tokens, layout consistency, responsive + accessibility foundations | Not started (earlier visual build exists — verify, do not rebuild) |
| 3 | Motion system | Not started |
| 4 | Winter/Summer catalogue, variants, galleries; ONE sample image set per model for approval | Not started (earlier "Phase 4 images" belongs here) |
| 5 | Admin, MFA, policies, security tests S1–S12 | Code exists locally (admin + auth); **live DB is PAUSED** — tests not run |
| 6 | SEO, performance, snapshot fallback, operations | Partially present (robots.txt); sitemap not generated |
| 7 | Full regression, security, accessibility, responsive; release candidate | Not started |
| 8 | Owner handover + Arabic guide | Not started |

## Verified facts (Phase 0, 2026-12-08 — updated after Supabase restore)
- Repo: `/home/user/linda-fashion/` — plain static site: HTML + CSS + vanilla JS, stdlib-only Python build/serve/verify scripts.
- Build: `python3 tools/build.py` → `dist/` (82 files, ~9.5 MB). Local preview: `python3 -m http.server 8123 --directory dist` (bound to 0.0.0.0). `dist/` deleted during Phase 0 cleanup (regenerable); rebuild with the same command.
- Git: local repo, single commit `ba11ac0` (tag `pre-blueprint-baseline`), **no remote**.
- Stack: **no framework** (vanilla JS). Data: static `assets/js/data/products.js` (Model 2001, 4 colours) + Supabase schema in `supabase/migrations/`.
- **Supabase restored 2026-12-08** (owner-approved): all services ACTIVE_HEALTHY (auth/db/storage/rest).
- **Live DB inventory (verified):** tables `products` (2: 2001 + 2002, both winter, published; prices 1200/1100, bundles 4×4500/4×4200, savings 300/200 — match brief F5), `product_variants` (9: 4 + 5 colours), `variant_images` (41, ALL approved; slots match brief: 2001 has 16 without mannequin_front, 2002 has 25 complete), `site_settings` (8 rows: whatsapp_number/link set, currency EGP, default_language en, inquiry messages AR/EN, domain/contact_email empty), `admin_allowlist` (1 row — owner).
- RLS: **enabled on all 5 tables**; 8 policies (admin ALL + public SELECT for products/variants/images/settings); `admin_allowlist` has no policy (manage via SQL only) ✔.
- Table name mapping vs brief proposal: `admin_allowlist` (not `admin_users`); `site_settings` has no `is_public` column (key/value only).
- **Images are NOT in Supabase storage** (`storage.objects` empty). `variant_images.storage_path` = local relative paths (`assets/img/products/...`); all 41 files exist locally (7.6 MB). Architecture = static site + local images + DB metadata mirror + static catalog fallback.
- Public sign-up disabled (`disable_signup=true`). TOTP enrol/verify enabled. site_url still points to a dead trycloudflare tunnel — must be repointed after a real URL exists.
- Local baseline (port 8123, 2026-12-08): 13/13 pages HTTP 200, 0 broken asset references. No headless browser in this session → screenshots/Lighthouse = **not measured**.
- No edge functions. Temporary probe API key `lf_deploy_probe` **deleted** 2026-12-08 (cleanup).
- Hardcoded `201012452636` WhatsApp number present in `tools/build.py`, `tools/verify.py`, `assets/js/catalog.js` (window.LF.WHATSAPP_NUMBER) — brief forbids hardcoded WhatsApp in code; move to site_settings later (Phase 5). Site_settings already carries the number, so the fix is to read from settings.
- Static catalog fallback (products.js) matches planned schema 1:1 — useful pause-resilience fallback.

## Risks (see phase0 report)
- Supabase free-plan pause (currently INACTIVE) — catalogue, auth, storage offline.
- Workspace 176 MB total vs 128 MB budget (uploads 14 MB + backups 69 MB + linda-fashion 93 MB).
- site_url points to dead tunnel; recovery emails would redirect to a dead URL.
- No remote git; workspace is the only copy unless owner downloads.

## Owner open decisions (from brief Section 10)
D1 wholesale-only wording, D2 default language, D3 currency display, D4 hosting/GitHub, D5 Supabase free-pause acceptance, D6 WhatsApp final link, D7 minimum quantities, D8 back-view references, D9 winter images status, D10 logo originals, D11 analytics, D12 derived tokens approval.

## File map
- `pages/` + `partials/` → source HTML; `assets/` → css/js/fonts/img; `tools/build.py` → build; `tools/serve.py` → dev server; `tools/verify.py` → admin flow tests (needs playwright, not installed).
- `supabase/migrations/*.sql` → schema (phase2); `staging/` → per-model image experiments (keep); `previews/site-evidence.html` → evidence dump (4.2 MB, candidate for cleanup); `dist/` → built output (regenerable).
- Backups: `/home/user/backups/linda-fashion/{phase0-2026-11-23,phase2-2026-11-24,phase3-2026-11-24}` (69 MB total) — owner has NOT confirmed holding a copy outside Arena.
