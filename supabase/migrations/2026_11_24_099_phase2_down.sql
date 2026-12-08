-- LINDA FASHION — Phase 2 · DOWN migration (rollback before any data enters the tables)
-- WARNING: destroys ALL data in these tables. Only safe right after Phase 2 migration.
-- Storage buckets are removed ONLY if empty; otherwise they are kept and must be emptied first.
DROP POLICY IF EXISTS catalog_admin_all ON storage.objects;
DROP POLICY IF EXISTS catalog_public_read ON storage.objects;
DELETE FROM storage.buckets WHERE id IN ('catalog-public', 'catalog-private')
  AND NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = storage.buckets.id);
DROP TABLE IF EXISTS public.variant_images;
DROP TABLE IF EXISTS public.product_variants;
DROP TABLE IF EXISTS public.products;
DROP TABLE IF EXISTS public.site_settings;
DROP TABLE IF EXISTS public.admin_allowlist;
DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.set_updated_at();
