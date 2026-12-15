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

## 2026-12-08 — GitHub linkage (owner request, before other phases)
- Owner requested connecting the project to GitHub before any further phases.
- Rebuilt `dist/` (working tree complete); git identity set (`LINDA FASHION` / heroxgamer92@gmail.com).
- Secret scan of working tree: clean (no service-role keys / passwords; anon key is publishable by design).
- Local commit `55f3545` "Phase 2/3 working tree: Supabase schema, admin dashboard, catalog, rebuilt dist".
- Created private repo **`heroxgamer92-png/linda-fashion`** on GitHub (owner provided classic PAT, repo scope).
- Pushed `main` with both commits; verified via GitHub API (default branch `main`, commits present).
- Token used only as env var for the push; **removed from `.git/config`** — verified no token stored anywhere in repo config.

## 2026-12-08 — site_url fix (owner request)
- Owner asked to fix the dead `site_url` (was a dead trycloudflare tunnel).
- Verified local server on :8123 healthy (13/13 pages 200).
- `update_auth_config` applied: site_url → `http://localhost:8123`; uri_allow_list cleaned to `localhost:8123`, `127.0.0.1:8123` (+ supabase.co); all dead tunnels removed; all other fields re-supplied unchanged (signup disabled, email on, TOTP on).
- Verified persisted via `get_auth_config`.
- Honest limitation: localhost:8123 is reachable only inside the sandbox. Owner-phone auth flows (password reset/login) still require a real public URL — host choice pending (Cloudflare Pages = leading free option, needs owner account).

## 2026-12-08 — Phase 1 (owner: "ابدأ المرحلة 1")
- Completed reference research → `docs/research-notes.md` (opened The Row, TOTEME, Leem, Mauzan, Abadia, Mytheresa; 3 adopted + 3 rejected principles).
- Confirmed architecture & content model (static site + Supabase + self-hosted fonts; matches brief font plan).
- Proposed 4 derived colour tokens; **owner approved as-is**.
- Applied tokens centrally in `assets/css/style.css`: added `--lf-ink #1F1B24`, `--lf-ivory-deep #EFEBE3`, `--lf-line #E3DED4`, `--lf-gold-text #7A5A2E`; re-pointed `--ink`, `--ivory-2`, `--line`, `--gold-ink` to them; replaced all hardcoded `#7A5E2C` with `var(--gold-ink)`. The 4 brand tokens (ivory/gold/plum/gray) **unchanged**.
- Rebuilt `dist/`; verified 13/13 pages still HTTP 200. Committed `076ba27` and pushed to GitHub.

## 2026-12-08 — Phase 2 (owner: "ابدأ المرحلة 2")
- Accessibility/responsive foundations:
  - assets/js/main.js: mobile menu now traps keyboard focus inside the open panel and returns focus to the hamburger on close (added focus trap + focus return; Escape/outside-click/link-close retained).
  - assets/css/style.css: tap targets raised to >=44px — hamburger 42->44, lang-btn min-height 40->44, wa-chip 40->44.
- Verified already present (confirmed): one h1/page, header/nav/main landmarks, skip-link, aria on hamburger + language, alt on all static + dynamically rendered images, gallery tablist/tab/aria-selected, 39 logical CSS properties, prefers-reduced-motion blocks, reveal fallback that never hides content.
- node --check main.js OK; rebuilt dist; all 10 key pages HTTP 200.
- Not measured: real-device 360/390/768/1280 rendering (no headless browser) — deferred to Phase 7 device matrix.
- Committed ce964a8 and pushed to GitHub.

## 2026-12-08 — Phase 3 (owner: "ابدأ")
- Unified restrained motion system:
  - assets/css/style.css: added duration tokens --dur-fast (.2s), --dur-base (.3s), --dur-slow (.7s).
  - Wired 11 .25s transitions -> var(--dur-fast), 7 .3s transitions -> var(--dur-base), reveal -> var(--dur-slow).
  - Confirmed already present: only 4 keyframes (hero cue, gallery fade, skeleton shimmer, modal fade), no parallax/rAF/ambient FX, central global prefers-reduced-motion block that zeroes animations/transitions and forces .reveal visible.
- CSS brace balance OK (661/661); rebuilt dist; all 10 key pages HTTP 200; tokens present in built CSS.
- No JS/content/image/data/schema/deploy changed.
- Committed 491a7af and pushed to GitHub.

## 2026-12-08 — Phase 5 (owner: skip Phase 4, start Phase 5)
- Admin/MFA/policies/security-tests S1-S12 review:
  - Verified browser client uses only the publishable anon key (no service-role/secret key).
  - Verified login flow (email+password -> TOTP) and admin guard (requireAdmin -> is_admin) in admin-*.js.
  - Verified live DB: RLS on all 5 tables, 8 policies, buckets catalog-public/catalog-private present, TOTP enroll+verify ON, sign-up/anonymous disabled, refresh rotation ON.
  - Confirmed WhatsApp is already settings-driven at runtime from site_settings (no fix needed).
- S10 PASSED: repo/build scan found no service-role keys, secrets, .env, or secret files.
- S8 FIXED: public.is_admin() did not check MFA (aal2). Updated it to require coalesce(auth.jwt()->>'aal','')='aal2' — applied to live DB with owner authorization, verified via pg_get_functiondef, saved as migration 2026_12_08_001_phase5_mfa_is_admin.sql.
- S1/S3/S6/S7/S9/S11/S12 recorded as NOT RUN (need owner session / DB write / second account) — never claimed as passed. Full log: docs/security-test-log.md.
- No site code/content/images/schema/deployment changed.

## 2026-12-08 — Phase 6 (owner: "ابدأ المرحلة 6")
- Pause-resilience snapshot fallback:
  - tools/export_snapshot.py (new): exports published catalogue (published products + variants + approved images) to dist/catalog-snapshot.json via anon key; RLS guarantees no drafts/pending leak.
  - catalog-store.js loadPublic(): falls back to the snapshot when the live DB fetch fails (showroom never blanks).
  - build.py runs the exporter at the end of every build (best-effort).
- tools/generate_sitemap.py (new): writes dist/sitemap.xml (public pages + published models) + robots Sitemap line; domain is a runtime argument, never hardcoded.
- Canonical + Organization JSON-LD: build.py drives these from a configurable SITE_URL; left empty (no canonical) until a real domain exists.
- docs/ops-and-backup.md (new): snapshot export, sitemap, canonical, DB+storage backup routine, Supabase free-tier pause/quota disclosure, keep-alive caveat.
- Verified: snapshot 2 products / 9 variants / 41 approved images (no drafts leaked); snapshot HTTP 200; node --check OK; all key pages 200; sitemap valid XML; canonical absent when SITE_URL empty.
- No content/images/data/schema/deploy changed.

## 2026-12-08 — Phase 7 (owner: "ابدأ المرحلة 7")
- Full regression: rebuild; all 13 pages + key assets (css/js/fonts/snapshot/robots) HTTP 200; no broken internal links.
- Accessibility (code-level): one h1/page, heading order h1->h2->h3 no skips, landmarks header/nav/main/footer, admin noindex vs public index, skip-link/focus-visible/aria, prefers-reduced-motion, RTL-safe logical properties, EN/AR lang switch. Real-device keyboard/screen-reader/contrast NOT measured (no headless browser).
- Catalogue/images: snapshot 2 published products / 9 variants / 41 approved images, no drafts/pending leaked.
- Security: S10 passed; S8 fixed (is_admin requires aal2); S1/S3/S6/S7/S9/S11/S12 NOT run (need owner session) — recorded as not run.
- Performance (LCP/CLS/INP): NOT MEASURED (no headless browser) — goals only, must measure on real device.
- Backup/rollback/recovery: release tag v0.1.0 created+pushed; media manifest staging/media-manifest.sha256 (41 images, SHA-256, verified OK); DB export routine documented in docs/ops-and-backup.md.
- Owner handover: Arabic guide staging/owner-guide-ar.md (sign-in/MFA, add model, season, colours, upload+pending, preview, publish/unpublish, WhatsApp, blank-site/login recovery, rollback, who to ask).
- Deploy NOT done (owner reversed deploy approval). Release candidate pending owner device/session steps.

## 2026-12-12 — Migration to GitHub + Claude Code review
- `41d389d` brief PDF added to `docs/`, snapshot refreshed, `tools/build_snapshot_db.py` added.
- `68b0a9f` `CLAUDE.md`: project overview, full code review (findings §4), phase plan 8–14 (§5). No code changed.

## 2026-12-13 — Phase 9: critical fixes (code only, no DB writes)
- `e545cb8` Admin lock-out fixed: TOTP enrolment is mandatory at sign-in (QR + secret) when no factor exists;
  failed factor lookup no longer continues at aal1; Settings can add a 2nd authenticator but never remove the last;
  `listFactors()` reads `user.factors` from `GET /auth/v1/user` (supabase-js behaviour).
- `117781a` WhatsApp keeps working when the DB is unreachable: snapshot carries allowlisted public settings;
  fallback order live settings → snapshot settings → build-time number. Snapshot refreshed from the live DB
  (product descriptions in the live DB differed from the hand-built snapshot).
- `414ca3b` Sitemap product URLs use `?id=`; product page also accepts `?slug=`.
- `83dfcd8` Late catalogue data rendered instead of dropped; settings + products in parallel, 8 s public timeout.
- `2aaaf04` Hero particles resume after being paused.
- `0ce0e97` Offline build keeps the previous `catalog-snapshot.json`.
- `fbfa302` **Admin dashboard list never rendered** (ReferenceError since the first commit) — fixed.
- `94516f6` **Every admin write was sent as a GET** (`rest()` argument order) — saves, uploads, approvals,
  publish, delete and settings never reached the DB. Fixed in `rest()`.
- `d5f315d` Publish: requires ≥1 colour + ≥1 approved photo; files move first, then status; rollback on failure;
  delete blocked while published; public pages skip private-bucket paths (no `[object Object]`).
- `1682c87` Password-reset redirect works under a sub-path host.
- `06e4999` DB strings escaped before `innerHTML`; modal Escape listeners no longer leak.
- `8d26c14` `default_language` and default inquiry messages from settings are used; WhatsApp button labels localised;
  no floating WA button on update-password.
- `7a6ee02` Scroll reveal: content visible without JS; no blanket 700 ms reveal; reduced motion respected.
- Tests: Playwright with mocked auth/storage (MFA 4 scenarios + Settings guard, publish 6 scenarios, WA 4 scenarios,
  slow/hanging DB, sub-path reset). Smoke run (12 pages × EN/AR × 390/1440 × live/DB-down = 96 loads): no page errors, no horizontal overflow,
  no `[object Object]`, RTL correct in AR, no error state. Only flag: the hidden, src-less MFA QR `<img>` on
  admin login counted as "broken" (not visible; gets its src at enrolment) — no fix needed.
  **Not run:** real owner login, real admin writes, security tests S1/S3/S6/S7/S9/S11/S12.
- Deferred: snapshot/sitemap auto-refresh after publishing (Phase 14 GitHub Action), absolute `og:image` (needs domain).

## 2026-12-13 — Ponytail skills + audit follow-ups
- `9afe49a` Ponytail skills `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt` (text only, MIT) in
  `.claude/skills/`. Not added: Ponytail hooks/plugin and gain/help/task-to-pr; Graphify (installs an unverified
  PyPI package each run, writes a repo map); OmniRoute (an AI gateway server, not a skill; routes data via third parties).
- `b886501` Editor: published designs no longer autosave (a half-typed price could go live); Save button only.
- `e47734e` Dashboard delete: row first (cascade), then Storage files.
- `0ff41b6` Editor: warning before replacing a photo on a published design (slot hides until the new one is approved).
- `8d04c2d` Content-Security-Policy `<meta>` on every page (scripts self + inline hashes; Supabase only);
  inline `onerror`/`onsubmit` moved into `main.js`.
- `1d33c40` Removed `assets/js/data/products.js` and `tools/build_snapshot_db.py` (dead, −342 lines).
- Tests (Playwright, mocked Supabase writes): autosave draft vs published, Save button on published, delete order +
  failed row delete keeps files, replace warning cancel/confirm, MFA 4 scenarios, 96-load smoke with CSP violation
  capture (0 violations), image-error fallback and search Enter without the inline handlers.
- Deferred to Phase 13: unit tests for price/bundle logic; `tools/verify.py` (needs Python Playwright, port 8080).

## 2026-12-13/14 — Owner review fixes, inspiration report, polish & motion
Urgent fixes from the owner's test of the GitHub Pages copy:
- `4b89066` Admin login QR drew nothing (GoTrue's raw SVG data URI); re-encoded. Phones get an "add to authenticator" link.
- `5338588` Editor season picker shared `.season-card` with Home → huge cards on both. Renamed `.season-option`.
- `17cfc87` Editor number fields show Latin digits; Arabic/Persian digits typed in are converted.
- `582583b` Home season cards: real photos, design count, empty seasons hidden, no decoration over text.
- `9c27a7d` Collections group by season when no collection is named. `80a2d04` Featured Designs copy + layout.
- `29cfcfb` Offer title uses the real bundle quantity; counts follow the page's digits. `1297a10` spacing.
- `e0121ab` Admin `.panel` style; `c425177` dashboard no sideways overflow on phones (cards).
- `31e567a` `docs/inspiration-report.md` (6 sites studied; approved by the owner 2026-12-14).
Second owner review (screenshots):
- `06710a4` Arabic headings never below line-height 1.45 (dots/descenders overlapped).
- `e7b71ed` Fake hero slider dots removed (one hero image). `6e78be9` One WhatsApp entry: header chip removed.
- `e7ee056` "Flexible minimum order" claim removed everywhere public (owner to confirm D7). The DB
  `minimum_order_note_*` still holds it but no public page shows it.
Polish (from the approved report):
- `2d36ace` `90429f1` Internal-looking notes removed (brand palette, pending boxes, "five standard views", price note).
- `e3f2691` Reveal 12px/600ms with 80ms stagger; gold divider lines draw out.
- `3260cd9` `42b8ec0` Cards: pause button (WCAG 2.2.2), rotation only on screen, desktop hover zoom + back view
  (loaded on first hover), gold line under the name. `0e3b110` RTL arrows mirrored.
- `c32480e` Product gallery: n/N counter, swipe, arrow keys, decode-then-cross-fade 300ms, next view preloaded.
- `cc0dfec` Phones: "Ask about this model" bar on the product page replaces the floating button.
- `f8515de` Scroll cue localised. `61a604c` Designs: empty season filters hidden, larger cards.
- Tests (Playwright, Supabase blocked → snapshot path): card 16/16, gallery 24/24, sticky bar 18/18, Arabic
  line-height audit 0 tight headings (9 pages × 390/1000), 96-load smoke: no errors/overflow/CSP violations
  (only the 8 known hidden-QR flags). **Not run:** live DB (host not allowed in this session), real phone, Lighthouse.

## 2026-12-14 — Development plan v1.0: Phase 0 + Phase 4A
Owner sent `docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf` (`e898c29`) with decisions D-01…D-10
(`docs/owner-decisions-2026-12-14.md`). Owner asked for Phase 0 and Phase 4A only.
Phase 0 (`230a148`):
- Test suite with Node's built-in runner (no packages for the site): `tests/unit` (prices, Arabic counts, bundle,
  pending/private slots, inquiry text) and `tests/e2e` (catalogue scenarios with Supabase mocked as healthy /
  failing / hanging / newer, smoke 10 routes × AR/EN × 5 widths, WhatsApp links). Node, not Python: it is what
  this session and CI have. CI: `.github/workflows/ci.yml` (installs Playwright only inside CI).
- Baseline `docs/baseline-2026-12/`: 16/24 pass, the 8 failures were the plan's C1–C4; lab LCP/CLS; 30 screenshots.
- Tags `phase-9` (`80d9a0c`) and `pre-redesign-2026-12` (`230a148`) created locally; the session's proxy refuses
  tag pushes → owner creates them on GitHub.
Phase 4A:
- `cf8f962` Snapshot and live DB in parallel, first valid answer shown, `data-catalog` state, failed only when both fail.
- `c94275f` No 6 s error clock; in-place refresh when live data arrives; honest error on the design page.
- `23cece9` Default HTML states honest (empty blocks hidden, name skeleton, noscript WhatsApp line); design page
  CLS 0.636 → 0.014 (photo frame reserved).
- `9036e60` Test for the design-page failure state.
- Results: unit 7/7, browser 25/25 (Supabase mocked; live DB not reachable from this session). Lab: cards on a
  hanging DB at ~5.7 s instead of ~13.7 s. LCP unchanged (photo weight — later phases).

## 2026-12-14 — Phase 1 (UX architecture) + D-09
- `a67bbf2` Arabic is the default language (saved choice wins); stored `default_language` no longer applied,
  its admin field removed (DB row unchanged). `472e859` Western digits in both languages (“1,100 ج.م.”).
- `50f0521` The build writes the Arabic text into the HTML (first paint was English for ~2 s on a slow phone).
- `ada0c87` Language tests. Results: unit 7/7, browser 29/29 (Supabase mocked).
- Phase 1 documents in `docs/phase1/`: `ux-architecture.md` (journeys, IA, URL plan, states inventory, decisions,
  owner facts), `content-audit.md` (generated by `tools/content_audit.py`: 164 keep · 15 rewrite · 21 remove ·
  1 owner-fact + DB text), `wireframes.html` → `wireframes/*.png` (5 screens × phone/desktop + filter sheet,
  rendered by `tests/wireframes.js`). Task test with traders: not run. Awaiting owner approval before Phase 2.

## 2026-12-14 — Owner fixes (PR #2)
- `0b67aa1` Admin preview fixed: the design page ignored `?preview=<slug>` (bug older than 4A); colour switch keeps
  the preview params. Tested on a published design (2002) and a draft with a pending image: 3/3.
- `99bad6d` Official WhatsApp glyph everywhere (float, footer, contact, design, wholesale) from one build token
  `{{WA_ICON:px}}`; colours unchanged.

## 2026-12-14 — Phase 2 (Visual system)
- Tokens (type scale, spacing, grid, tap, focus ring) and opt-in components (buttons, chips, swatches, design card,
  gallery, forms, bottom sheet) in `style.css`. Global fixes only: Arabic letter-spacing 0, plum focus ring, 44 px buttons.
- `styleguide.html` (noindex) shows every token, component and state in AR/EN.
- Tests: `tests/unit/contrast.test.js` (18 pairs, AA), `tests/e2e/arabic-type.test.js` (10 pages),
  `tests/visual-diff.js` (40 shots vs the pre-Phase-2 baseline: English 0 changes; Arabic tracking only).
- Notes: `docs/phase2/visual-system.md`. Waiting on the owner: approve plum primary buttons; style guide review.

## 2026-12-15 — Phase 3 (pages)
- `ac0a8aa` Primary buttons solid plum, gold for details only (owner approved). `e64bbed` CS-17 header/footer/WhatsApp
  safe zone. `bdc279b` CS-09 Home "House Edit". `2ba4e6e` CS-10 Collections season chapters (+ optional season
  settings in Admin). `a06308f` CS-11 guided WhatsApp inquiry on Wholesale. `f7f0e11` About + Contact, facts only.
- Tests: unit 36/36, browser 72/72 (Supabase mocked). Real phone: not run. Notes: `docs/phase3/page-notes.md`.
- Waiting on the owner: approve each page on phone + computer; sign off the new copy (checklist in the notes).

## 2026-12-15 — Owner feedback on Phase 3 (PR #4, merged)
- `a6b3a25` Phone header shows the LINDA FASHION wordmark beside the mark. Home hero on phones/tablets: full-screen photo,
  copy on a dark plum gradient, soft entrance (off with reduced motion). Desktop unchanged (owner).

## 2026-12-15 — Phase 4 (catalogue and design page)
- `552428a` CS-07 calm card. `26a6f38` CS-08 design page + CS-05 back-view tile + D-07 plain bundle line.
  `4a1f6ff` CS-12 filters above 8 designs + phone sheet. `eef4c54` CS-13 responsive WebP (masters untouched, 41/41).
- Tests: unit 38/38, browser 91/91. Lab numbers and deviations: `docs/phase4/notes.md`. Real phone: not run.
- Owner: Arabic name for "Original" = جملي (to be entered in the admin; DB not touched by Claude).

## 2026-12-15 — Admin fixes from the owner's test (PR #6, merged)
- Editor: a published design shows "حفظ التغييرات" (saves and stays published). "حفظ كمسودة" never changed the status;
  the save never sent it. Editor photos showed broken: `window.LF_ROOT` was never defined. Login code label reads
  "شفرة التحقق (6 أرقام)"; Western digits in the 2FA text.

## 2026-12-15 — Phase 5 (motion)
- `e362da1` tokens + 16 px reveal/hero. `ad61da5` dead hero particles/parallax removed. `774955e` parallax on season
  chapter photos (≤16 px, desktop only). `02f215f` card hover 200 ms, zoom 1.03. `ce340e2` swatches 150 ms, ≤1.06.
  `a6e46ed` season cross-fade 300 ms. `a4a4c50` stagger 120 ms. `0554b29` card rotation 4.5 s.
  `3e01d04` Collections phone CLS 0.092 → 0.
- Tests: unit 38/38, browser 105/105. Lab numbers: `docs/phase5/notes.md`. Real phone: not run.
