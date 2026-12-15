# LINDA FASHION — PROJECT STATE

_Agent-maintained continuity file. Update before ending every turn. Read this first after any context loss or new session._

## Last updated
- 2026-12-15 (Phase 5) — Motion per plan §10, one commit per family (notes `docs/phase5/notes.md`). Unit 38/38,
  browser 105/105. Collections phone CLS 0.092 → 0. **Waiting for the owner to approve a motion sample.**
  PR #6 (admin save label, editor photos, login label) merged. Owner still to type "جملي" in the admin.
- 2026-12-15 (Phase 4) — Cards, design page, filters, responsive images done (notes `docs/phase4/notes.md`).
  Unit 38/38, browser 91/91. **Waiting for owner approval of the cards and the design page.** Owner to type
  "جملي" as the Arabic name of colour Original (Model 2001) in the admin. Phase 3 pages approved; desktop home kept.
- 2026-12-15 (Phase 3) — Pages rebuilt per the plan (buttons, CS-17, CS-09, CS-10, CS-11, About + Contact), one
  commit each; notes `docs/phase3/page-notes.md`. Unit 36/36, browser 72/72. **Waiting for the owner to approve each
  page (phone + computer) and sign off the new copy.** DB untouched; D-06 DB question still open.
- 2026-12-15 — PR #2 merged into `main` by Claude (merge commit `b9e6d3c`, branch kept) on the owner's request.
  **Standing owner rule:** any PR whose checks all pass → Claude merges it itself (Create a merge commit, keep the
  branch) when permitted, and tells the owner in one line. If the merge is refused, tell the owner to merge.
- 2026-12-14 (Phase 2) — Admin preview fix + official WhatsApp icon in PR #2. Phase 2 visual system done:
  tokens + components + `dist/styleguide.html` (notes `docs/phase2/visual-system.md`). Live pages changed only
  by the global fixes (Arabic tracking 0, focus ring, 44 px buttons). **Stopped for owner review of the style guide.**
  Open owner questions: plum primary buttons (Phase 2), DB descriptions / minimum note (D-06, unanswered).
- 2026-12-14 (Phase 1) — PR #1 merged; GitHub Pages now serves `main` (owner). D-09 implemented (Arabic default,
  Western digits, Arabic baked into HTML). Phase 1 documents in `docs/phase1/` — **waiting for owner approval
  before Phase 2.** Next owner question: design descriptions / minimum note in the DB (D-06), see ux-architecture §7.
- 2026-12-14 (owner answers) — Owner exported the 5 tables to CSV **outside GitHub**: products 2, product_variants 9,
  variant_images 41, site_settings 8, admin_allowlist 1 (matches the snapshot: 2 / 9 / 41; snapshot keeps 7 public
  setting keys by design). Supabase is **active, not paused**. Original photos are on the owner's phone.
  `sha256sum -c staging/media-manifest.sha256` run in the session: **41/41 OK**. PR #1 (branch → `main`) CI green,
  mergeable; owner merges it from the phone, then points GitHub Pages at `main`. Tags: owner later, via Releases.
- 2026-12-14 (later) — Owner's **Development Plan v1.0** adopted (`docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf`,
  decisions in `docs/owner-decisions-2026-12-14.md`). **Phase 0 and Phase 4A done**; owner said: stop after 4A, no
  further phase without approval. Tests: `tests/` (see `tests/README.md`), CI in `.github/workflows/ci.yml`,
  baseline + after-4A numbers in `docs/baseline-2026-12/`. PR branch → `main` opened for D-01 (not merged).
  Waiting on the owner: tags on GitHub, CSV export of the 5 tables, photo masters location + manifest check,
  Pages source / Supabase status / Site URL. D-02 and D-06 need live DB edits (backup + approval first).
  D-09 (Arabic default, Western digits) not implemented yet — Phase 1.
- 2026-12-14 — Owner review fixes + approved inspiration report (`docs/inspiration-report.md`) + polish/motion
  done (25 commits since `4b89066`, see CHANGELOG). Still **no live DB write**. Open for the owner: confirm the
  minimum-order wording (D7) and clear `minimum_order_note_*` in the admin if it is wrong; test on a real phone.
- 2026-12-13 — **Phase 9 (critical fixes) DONE in code** on branch `claude/youthful-allen-bpnmx4` (GitHub remote,
  Claude Code cloud session). 13 fix commits, see CHANGELOG. **No live DB write was made.** Tested with
  Playwright against mocked auth/storage and with the real (read-only) Supabase REST; not yet tested with the
  owner's real login.
- Project now continues from `CLAUDE.md` (overview, review findings, phase plan 8–14). Sections below dated
  2026-12-08 are history from the LM Arena sessions; the Arena paths (`/home/user/backups/…`) no longer exist.

- 2026-12-13 (later) — Ponytail audit follow-ups: no autosave on published designs, delete row-then-files,
  replace-photo warning on published designs, CSP on every page, dead code removed. Ponytail skills
  (ponytail, -review, -audit, -debt) added in `.claude/skills/`. Graphify/OmniRoute rejected (see CHANGELOG).
- Test copy: GitHub Pages from this branch → `https://heroxgamer92-png.github.io/linda-fashion/dist/` (owner must
  enable it in Settings → Pages; test only, not the release). Local read-only data copy taken before the owner's
  test: `backups/db-2026-12-13-before-admin-test.json` (git-ignored; published rows + public settings only).
- **Repo is PUBLIC** (not private as older notes say). `staging/` (22 MB) kept for now on owner's instruction.

### Owner actions needed now
1. Enable GitHub Pages (branch `claude/youthful-allen-bpnmx4`, root), set Supabase Site URL + redirect URLs, export
   the 5 tables to CSV, then sign in on the phone (QR enrolment is mandatory) and run the admin walkthrough.
2. Tag `phase-9` must be created by the owner (the session's git proxy refuses tag pushes).
- Original photos: the owner holds them on their phone (they are the photos sent to LM Arena). Arena `backups/` not held.

## Phase map (CLAUDE.md numbering, continues the brief's)
| Phase | Scope | Status |
|---|---|---|
| 8 | Housekeeping (README, this file in full, phase0-report note) | Not started (this header is the interim update) |
| 9 | Critical fixes (code only) | **DONE 2026-12-13** — awaiting owner's real-login walkthrough |
| 10–14 | Frontend features, schema/security, content decisions, QA, release | Not started — see CLAUDE.md §5 |

## Phase map (brief numbering, 2026-12-08 history)

| Brief phase | Scope | Status |
|---|---|---|
| 0 | Inspect, back up, baseline, capability tests, workspace plan | **DONE (audit only)** — awaiting owner approval of report + cleanup list |
| 1 | Architecture/content model confirmation; derived tokens proposal | **DONE** — research notes + derived tokens approved & applied centrally (2026-12-08) |
| 2 | Tokens, layout consistency, responsive + accessibility foundations | **DONE** — mobile menu focus trap + focus return, tap targets ≥44px (2026-12-08) |
| 3 | Motion system | **DONE** — unified duration tokens (--dur-fast/base/slow) wired to transitions; reduced-motion coverage kept (2026-12-08) |
| 4 | Winter/Summer catalogue, variants, galleries; ONE sample image set per model for approval | **SKIPPED** — owner skipped (20+ models would take long); resumes when factory photos are ready |
| 5 | Admin, MFA, policies, security tests S1–S12 | **DONE (code + S8 fix)** — admin/MFA/policies verified; S10 passed; **S8 fixed** (`is_admin()` now requires aal2); S1/S3/S6/S7/S9/S11/S12 not run (need owner session) (2026-12-08) |
| 6 | SEO, performance, snapshot fallback, operations | **DONE** — snapshot fallback (pause resilience), sitemap generator, canonical/JSON-LD from configurable SITE_URL, ops/backup doc (2026-12-08) |
| 7 | Full regression, security, accessibility, responsive; release candidate | **DONE (release candidate)** — full regression 13/13 pages + assets 200, no broken links; code-level a11y; S10 passed + S8 fixed; tag `v0.1.0`; media manifest. Real-device visual/perf + S1/S3/S6/S7/S9/S11/S12 + deploy still need owner (2026-12-08) |
| 8 | Owner handover + Arabic guide | **DONE** — Arabic owner guide at `staging/owner-guide-ar.md` (sign-in/MFA, add model, publish, WhatsApp, recovery, rollback) |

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
- Public sign-up disabled (`disable_signup=true`). TOTP enrol/verify enabled. **site_url FIXED 2026-12-08**: now `http://localhost:8123` (the real current host); uri_allow_list cleaned to `localhost:8123`, `127.0.0.1:8123` (+ supabase.co). All dead tunnels removed. NOTE: localhost:8123 is reachable only inside the sandbox — owner-phone auth flows still need a real public URL (host choice pending, Cloudflare Pages = leading free option).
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
D1 wholesale-only wording, D2 default language, D3 currency display, D4 hosting/GitHub (GitHub now resolved — repo linked 2026-12-08), D5 Supabase free-pause acceptance, D6 WhatsApp final link, D7 minimum quantities, D8 back-view references, D9 winter images status, D10 logo originals, D11 analytics, D12 derived tokens approval.

## GitHub linkage (2026-12-08)
- Remote: `origin` → **https://github.com/heroxgamer92-png/linda-fashion** (private, default branch `main`).
- Commits pushed: `ba11ac0` (baseline), `55f3545` (phase 2/3 working tree). Verified on GitHub via API.
- Owner provided a classic PAT (repo scope) — used only as an env var for the push; **not stored in any file, not committed**. `.git/config` verified clean (no token).
- Future pushes need the token again (env var) or owner runs them; token expiry is owner's choice (set to no expiry).
- NOTE: `git fetch` locally needs auth — pass the token via env var or credential helper when fetching.

## File map
- `pages/` + `partials/` → source HTML; `assets/` → css/js/fonts/img; `tools/build.py` → build; `tools/serve.py` → dev server; `tools/verify.py` → admin flow tests (needs playwright, not installed).
- `supabase/migrations/*.sql` → schema (phase2); `staging/` → per-model image experiments (keep); `previews/site-evidence.html` → evidence dump (4.2 MB, candidate for cleanup); `dist/` → built output (regenerable).
- Backups: `/home/user/backups/linda-fashion/{phase0-2026-11-23,phase2-2026-11-24,phase3-2026-11-24}` (69 MB total) — owner has NOT confirmed holding a copy outside Arena.
