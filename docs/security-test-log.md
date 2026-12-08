# Security Test Log — S1–S12

Project: Linda Fashion — Supabase `kwadbcyzpcmpkisophkg`
Date: 2026-12-08
Evidence rule (from brief): each test records date, method, and result. A test not run is marked **NOT RUN**, never "passed".

## Standing constraints in force
- No live DB **write** operations (owner declined a live DB walkthrough).
- Owner credentials are never requested, seen, or set by the agent.
- Tests that require an owner login, a second test account, or a DB write are NOT RUN unless the owner authorizes/performs them.

## Results

| # | Test | Method | Result |
|---|------|--------|--------|
| S1 | Owner signs in with password + MFA; create/edit/preview/publish/unpublish/archive/delete a test model | Requires owner login + DB write | **NOT RUN** — needs owner login; no DB writes performed |
| S2 | Signed-out visitor opens /admin + each admin API/page directly | Static check of admin guard | **CODE VERIFIED** — `requireAdmin()` redirects to login when no session; not executed end-to-end |
| S3 | A second owner-created account opens /admin; new signup impossible | Requires owner-created test account | **NOT RUN** — needs a second account; sign-up is disabled in auth config (verified) |
| S4 | Public client (anon) selects products → only published | Verified policy in live DB | **POLICY VERIFIED** — `products_public_read` uses `status='published'`; end-to-end not executed |
| S5 | Public client selects images of a published model whose slot is Pending/draft | Verified policy in live DB | **POLICY VERIFIED** — `images_public_read` requires `review_status='approved'`; end-to-end not executed |
| S6 | Public client attempts insert/update/delete on all tables | Would be a live DB write attempt | **NOT RUN** — write operations not performed per constraint |
| S7 | Public client lists/downloads private buckets; uploads to public bucket | Would be a live Storage write/read attempt | **NOT RUN** — write operations not performed; buckets exist and are configured (verified) |
| S8 | Owner session without MFA tries a write → rejected (aal2) | Applied `CREATE OR REPLACE FUNCTION public.is_admin()` adding the `aal2` check; verified via `pg_get_functiondef` | **FIXED** — `is_admin()` now also requires `coalesce(auth.jwt()->>'aal','')='aal2'`. TOTP enroll+verify confirmed ON in auth config (`mfa_totp_enroll_enabled`/`mfa_totp_verify_enabled: true`). Final end-to-end sign-in still needs an owner session. |
| S9 | Log out; replay old/expired token | Requires owner session | **NOT RUN** — needs owner login |
| S10 | Search repo, build output, browser bundle for service-role keys, passwords, private URLs | `grep` scan of assets/, pages/, partials/, tools/ + git-tracked files | **PASSED** — no service-role/secret keys, no `.env`, no secret files tracked. Only the publishable anon key is present (public by design). |
| S11 | Upload non-image / oversized / script-extension file | Requires live Storage write | **NOT RUN** — write operations not performed; buckets enforce MIME + 5 MB cap (configured) |
| S12 | Unpublish a model, reload public site → disappears from pages + sitemap | Requires admin write | **NOT RUN** — DB write not performed |

## Summary
- **RUN + PASSED:** S10 only.
- **CODE/POLICY VERIFIED (not executed end-to-end):** S2, S4, S5.
- **NOT RUN (needs owner login / DB write / second account):** S1, S3, S6, S7, S9, S11, S12.
- **FIXED (applied + DB-verified):** S8 — `is_admin()` now requires `aal2`; applied to the live DB on 2026-12-08 with owner authorization.

## S8 fix (the one DB change Phase 5 needs)
`public.is_admin()` must require a completed MFA session:
```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
          SELECT 1 FROM public.admin_allowlist a
          WHERE a.email = lower(coalesce(auth.jwt() ->> 'email',''))
        )
   AND coalesce(auth.jwt() ->> 'aal','') = 'aal2';
$$;
```
This is **non-destructive** — it only adds an MFA requirement. It requires a live DB write, so it is applied only after owner authorization.

**Status (2026-12-08):** Applied to the live DB with owner authorization. Verified via `pg_get_functiondef` (the `AND coalesce(auth.jwt() ->> 'aal','') = 'aal2'` clause is present) and saved as migration `supabase/migrations/2026_12_08_001_phase5_mfa_is_admin.sql`.
