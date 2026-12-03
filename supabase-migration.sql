-- ==============================================================================
-- RIVANI ART - SUPABASE MIGRATION (AI Flag, Global Visibility Settings, Ordering)
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Add AI-generated flag, display_order, and collection_tier to artworks table
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS is_ai_generated BOOLEAN DEFAULT false;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS display_order INTEGER;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS collection_tier TEXT;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS site_section TEXT DEFAULT 'main';

-- Initialize display_order for existing artworks
UPDATE public.artworks SET display_order = id WHERE display_order IS NULL;
UPDATE public.artworks SET site_section = 'main' WHERE site_section IS NULL;

CREATE INDEX IF NOT EXISTS idx_artworks_display_order ON public.artworks (display_order);
CREATE INDEX IF NOT EXISTS idx_artworks_is_ai ON public.artworks (is_ai_generated);
CREATE INDEX IF NOT EXISTS idx_artworks_collection_tier ON public.artworks (collection_tier);
CREATE INDEX IF NOT EXISTS idx_artworks_site_section ON public.artworks (site_section);

-- 4. Create newsletter_subscribers table for Welcome Keep-in-Touch Popup
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id BIGSERIAL PRIMARY KEY,
    name TEXT,
    email TEXT NOT NULL,
    source TEXT DEFAULT 'welcome_popup',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT INSERT ON TABLE public.newsletter_subscribers TO anon;
GRANT ALL ON TABLE public.newsletter_subscribers TO authenticated;
GRANT ALL ON TABLE public.newsletter_subscribers TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can subscribe to newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Public can subscribe to newsletter" ON public.newsletter_subscribers
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Admins can view subscribers" ON public.newsletter_subscribers
FOR SELECT TO authenticated USING (true);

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
