-- 2026-12-08 — Phase 5: require a completed MFA session for admin privileges
-- S8 fix: is_admin() now also requires assurance level aal2 (TOTP completed).
-- Non-destructive: only adds the MFA check; no data is removed.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
          SELECT 1 FROM public.admin_allowlist a
          WHERE a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
   AND coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;
