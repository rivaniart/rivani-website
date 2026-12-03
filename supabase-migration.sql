-- ==============================================================================
-- RIVANI ART - SUPABASE MIGRATION (AI Flag, Global Visibility Settings, Ordering)
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Add AI-generated flag, display_order, and collection_tier to artworks table
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS is_ai_generated BOOLEAN DEFAULT false;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS display_order INTEGER;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS collection_tier TEXT;

-- Initialize display_order for existing artworks
UPDATE public.artworks SET display_order = id WHERE display_order IS NULL;

CREATE INDEX IF NOT EXISTS idx_artworks_display_order ON public.artworks (display_order);
CREATE INDEX IF NOT EXISTS idx_artworks_is_ai ON public.artworks (is_ai_generated);
CREATE INDEX IF NOT EXISTS idx_artworks_collection_tier ON public.artworks (collection_tier);

-- 2. Create site_settings table for global website controls
CREATE TABLE IF NOT EXISTS public.site_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    hide_ai_artworks BOOLEAN DEFAULT false,
    hide_all_prices BOOLEAN DEFAULT false,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.site_settings (id, hide_ai_artworks, hide_all_prices)
VALUES (1, false, false)
ON CONFLICT (id) DO NOTHING;

-- 3. Grant permissions and configure RLS for site_settings
GRANT SELECT ON TABLE public.site_settings TO anon;
GRANT ALL ON TABLE public.site_settings TO authenticated;
GRANT ALL ON TABLE public.site_settings TO service_role;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view site settings" ON public.site_settings;
CREATE POLICY "Public can view site settings" ON public.site_settings
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
CREATE POLICY "Admins can update site settings" ON public.site_settings
FOR ALL TO authenticated USING (true) WITH CHECK (true);
