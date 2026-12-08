# PHASE 5 REPORT — Admin, MFA, policies, security tests
Date: 2026-12-08
Owner instruction: skip Phase 4 (20+ models would take long); start Phase 5.

## 1. Goal
Admin area, MFA, database policies, and security tests S1–S12. Code/DB review + the one required security fix. No deployment, no content/image change.

## 2. What was already present (verified, not assumed)
- Admin area exists: `pages/admin/` (login, dashboard, product editor, settings) + `assets/js/admin-*.js`.
- Browser client uses **only the publishable anon key** — no service-role/secret key in the bundle. Reads/writes carry the visitor's own JWT; the DB enforces access.
- Login flow: email + password → lists factors → verifies TOTP (`admin-login.js`); `mfa_totp_enroll/verify` confirmed ON in auth config.
- Every admin page is guarded by `requireAdmin()` → `whoami()` → `isAdmin()` which calls `/rest/v1/rpc/is_admin`. Signed-out visitors are redirected to login.
- RLS enabled on all 5 tables; **8 policies** in the live DB (products/variants/images/settings × public-read + admin-all). Policies match the brief.
- Storage buckets `catalog-public` (public) and `catalog-private` (private) exist, both 5 MB cap + image MIME allow-list.
- Public sign-up DISABLED (`disable_signup: true`); anonymous users disabled; refresh-token rotation ON.
- WhatsApp: confirmed **already settings-driven at runtime** — `catalog-store.js` reads `whatsapp_number`/`whatsapp_link` from `site_settings` and overrides the fallback default. No fix needed.

## 3. Security tests S1–S12 (full log: docs/security-test-log.md)
- **S10 PASSED** — repo + build scan: no service-role keys, no secrets, no `.env`, no secret files tracked. Only the public anon key present (by design).
- **S8 FIXED** — `public.is_admin()` did NOT check MFA (aal2). Updated it to also require `coalesce(auth.jwt()->>'aal','')='aal2'`. Applied to the live DB with owner authorization; verified via `pg_get_functiondef`; saved as migration. Non-destructive (only adds the MFA requirement).
- **Code/policy verified (not executed end-to-end):** S2 (admin guard), S4 (published-only reads), S5 (approved images only).
- **NOT RUN (need owner login / DB write / second account):** S1, S3, S6, S7, S9, S11, S12. Recorded as "not run" with the reason — never claimed as passed.

## 4. What changed this phase
- `public.is_admin()` in the live Supabase DB — added the aal2 (MFA) requirement (S8 fix).
- `supabase/migrations/2026_12_08_001_phase5_mfa_is_admin.sql` — migration record of the S8 fix.
- `docs/security-test-log.md` — S1–S12 evidence log.
- No site code, content, images, schema tables, or deployment changed.

## 5. Tests run and real results
- `get_auth_config` → TOTP ON, sign-up off, anonymous off, rotation ON.
- `pg_get_functiondef(is_admin)` → aal2 clause present.
- `pg_policies` → 8 policies intact after the function change.
- `storage.buckets` → 2 buckets present.
- S10 grep scan → clean.

## 6. Not measured / not run
- End-to-end S1/S3/S6/S7/S9/S11/S12 need an owner session, a second test account, or live write attempts — not performed under the no-DB-write constraint. These must be run by the owner (or with explicit authorization) before release; see the handover checklist.

## 7. Risks / open items
- Final S1–S12 execution with a real owner session is still required (Phase 7 regression / owner handover).
- site_url is still localhost:8123 (sandbox-only); owner-phone auth needs the real production URL once hosted.
- Supabase free-plan pause risk persists; static catalogue snapshot fallback is planned for Phase 6.

## 8. Owner action required
- **Approve Phase 5** to proceed to Phase 6 (SEO/performance/snapshot-fallback/ops).
- Optional: to fully close S1–S12, the owner signs in with password + TOTP and confirms the admin flow; this is an owner action, not an agent action.

## 9. Next phase and what I will not touch
Next: Phase 6 (SEO, performance, static snapshot fallback, ops). I will not change content, images, data tables, or deploy without approval.
