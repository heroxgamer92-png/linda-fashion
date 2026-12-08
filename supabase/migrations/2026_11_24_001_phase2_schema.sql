-- ═══════════════════════════════════════════════════════════════════════════
-- LINDA FASHION — Phase 2 · Schema (migration: phase2_schema)
-- Rollback: see supabase/migrations/2026_11_24_099_phase2_down.sql
-- ═══════════════════════════════════════════════════════════════════════════

-- ---------- products (one row per design; exactly one season each) ----------
CREATE TABLE public.products (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                    text NOT NULL UNIQUE
                          CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  model_number            text NOT NULL UNIQUE
                          CHECK (model_number ~ '^[A-Za-z0-9-]{1,32}$'),
  season                  text NOT NULL
                          CHECK (season IN ('winter','summer')),
  name_en                 text NOT NULL CHECK (length(btrim(name_en)) > 0 AND length(name_en) <= 120),
  name_ar                 text NOT NULL CHECK (length(btrim(name_ar)) > 0 AND length(name_ar) <= 120),
  description_en          text NOT NULL DEFAULT '',
  description_ar          text NOT NULL DEFAULT '',
  price_piece_egp         integer NOT NULL CHECK (price_piece_egp >= 0),
  bundle_qty              integer CHECK (bundle_qty > 0),
  bundle_price_egp        integer CHECK (bundle_price_egp >= 0),
  bundle_regular_price_egp integer CHECK (bundle_regular_price_egp >= 0),
  bundle_saving_egp       integer GENERATED ALWAYS AS (bundle_regular_price_egp - bundle_price_egp) STORED,
  minimum_order_note_en   text,
  minimum_order_note_ar   text,
  status                  text NOT NULL DEFAULT 'draft'
                          CHECK (status IN ('draft','published','archived')),
  sort_order              integer NOT NULL DEFAULT 100,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bundle_complete CHECK (
    (bundle_qty IS NULL AND bundle_price_egp IS NULL AND bundle_regular_price_egp IS NULL)
    OR (bundle_qty IS NOT NULL AND bundle_price_egp IS NOT NULL AND bundle_regular_price_egp IS NOT NULL)),
  CONSTRAINT bundle_regular_matches_piece CHECK (
    bundle_regular_price_egp IS NULL OR bundle_regular_price_egp = bundle_qty * price_piece_egp),
  CONSTRAINT bundle_price_not_above_regular CHECK (
    bundle_price_egp IS NULL OR bundle_price_egp <= bundle_regular_price_egp)
);
CREATE INDEX products_status_idx ON public.products (status);
CREATE INDEX products_season_idx ON public.products (season);

-- ---------- product_variants (one row per color per product) ----------
CREATE TABLE public.product_variants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  color_name_en   text NOT NULL CHECK (length(btrim(color_name_en)) > 0),
  color_name_ar   text NOT NULL CHECK (length(btrim(color_name_ar)) > 0),
  color_slug      text NOT NULL CHECK (color_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  swatch_hex      text NOT NULL CHECK (swatch_hex ~ '^#[0-9A-Fa-f]{6}$'),
  swatch_gradient text,
  is_available    boolean NOT NULL DEFAULT true,
  sort_order      integer NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, color_slug)
);
CREATE INDEX product_variants_product_idx ON public.product_variants (product_id);

-- ---------- variant_images (slot is a closed set; missing slots simply absent) ----------
CREATE TABLE public.variant_images (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id    uuid NOT NULL REFERENCES public.product_variants (id) ON DELETE CASCADE,
  slot          text NOT NULL
                CHECK (slot IN ('model_front','model_back','mannequin_front','mannequin_back','isolated')),
  storage_path  text NOT NULL CHECK (length(btrim(storage_path)) > 0),
  alt_en        text NOT NULL DEFAULT '',
  alt_ar        text NOT NULL DEFAULT '',
  width         integer CHECK (width IS NULL OR width > 0),
  height        integer CHECK (height IS NULL OR height > 0),
  review_status text NOT NULL DEFAULT 'pending'
                CHECK (review_status IN ('pending','approved')),
  sort_order    integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (variant_id, slot)
);
CREATE INDEX variant_images_variant_idx ON public.variant_images (variant_id);
CREATE INDEX variant_images_review_idx  ON public.variant_images (review_status);

-- ---------- site_settings (public config only — NEVER secrets) ----------
CREATE TABLE public.site_settings (
  key        text PRIMARY KEY CHECK (key ~ '^[a-z][a-z0-9_.]{0,63}$'),
  value      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- admin_allowlist (exactly one row: the owner) ----------
CREATE TABLE public.admin_allowlist (
  email      text PRIMARY KEY
             CHECK (email = lower(email) AND position('@' in email) > 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- updated_at maintenance ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER products_set_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- is_admin(): only an allowlisted email is the admin ----------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_allowlist a
    WHERE a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ════════════════════════════════════════════════════════════════════════
-- Row-level security — enabled on EVERY table; no anonymous writes ever
-- ════════════════════════════════════════════════════════════════════════
ALTER TABLE public.products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variant_images   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_allowlist  ENABLE ROW LEVEL SECURITY;

-- catalog reads: published products only, their variants, their approved images
CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING (status = 'published');
CREATE POLICY products_admin_all ON public.products
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY variants_public_read ON public.product_variants
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p
                 WHERE p.id = product_variants.product_id AND p.status = 'published'));
CREATE POLICY variants_admin_all ON public.product_variants
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY images_public_read ON public.variant_images
  FOR SELECT TO anon, authenticated
  USING (review_status = 'approved'
         AND EXISTS (SELECT 1 FROM public.product_variants v
                     JOIN public.products p ON p.id = v.product_id
                     WHERE v.id = variant_images.variant_id AND p.status = 'published'));
CREATE POLICY images_admin_all ON public.variant_images
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- settings + allowlist: settings are public config (blueprint §6.3), owner-only writes; allowlist invisible
CREATE POLICY settings_public_read ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY settings_admin_all ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
-- admin_allowlist: intentionally NO policies and NO grants below.

-- ---------- privileges (belt and braces under RLS) ----------
REVOKE ALL ON public.products, public.product_variants, public.variant_images,
             public.site_settings, public.admin_allowlist FROM anon, authenticated;
GRANT SELECT ON public.products, public.product_variants, public.variant_images, public.site_settings TO anon;
GRANT SELECT ON public.products, public.product_variants, public.variant_images, public.site_settings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products, public.product_variants, public.variant_images, public.site_settings TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ---------- storage buckets: catalog-public (approved) / catalog-private (pending, drafts) ----------
-- MIME types and a 5 MB cap are enforced by Storage itself (defense in depth behind client checks).
-- Images are NOT in Storage yet this phase; buckets declared so the design is enforced from day one.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('catalog-public', 'catalog-public', true, 5242880, ARRAY['image/jpeg','image/png','image/webp']),
       ('catalog-private', 'catalog-private', false, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY catalog_public_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'catalog-public');
CREATE POLICY catalog_admin_all ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id IN ('catalog-public', 'catalog-private') AND public.is_admin())
  WITH CHECK (bucket_id IN ('catalog-public', 'catalog-private') AND public.is_admin());

-- ---------- site settings seed (public config ONLY — no secrets, ever) ----------
INSERT INTO public.site_settings (key, value) VALUES
  ('whatsapp_number',            '201012452636'),
  ('whatsapp_link',              'https://wa.me/201012452636'),
  ('default_inquiry_message_en', 'Hello LINDA FASHION, I would like to inquire about your designs.'),
  ('default_inquiry_message_ar', 'مرحبًا LINDA FASHION، أود الاستفسار عن تصاميمكم.'),
  ('currency',                   'EGP'),
  ('default_language',           'en'),
  ('domain',                     ''),
  ('contact_email',              '');
-- domain and contact_email stay EMPTY until the owner supplies them — never invented.

-- ---------- the single admin (owner) ----------
INSERT INTO public.admin_allowlist (email) VALUES ('heroxgamer92@gmail.com');
