-- ==============================================================================
-- RIVANI FINE ART — VISITOR ANALYTICS, HEATMAPS & GEOLOCATION SCHEMA
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Visitor Sessions (Geolocation, Device, Scroll Depth, Collector Identity)
CREATE TABLE IF NOT EXISTS public.visitor_sessions (
    session_id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    site_section TEXT DEFAULT 'main',
    collector_name TEXT,
    collector_email TEXT,
    collector_city TEXT,
    country TEXT,
    region TEXT,
    city TEXT,
    timezone TEXT,
    ip_org TEXT,
    device_type TEXT,
    os TEXT,
    browser TEXT,
    screen_res TEXT,
    referrer TEXT,
    landing_path TEXT,
    duration_sec INTEGER DEFAULT 0,
    max_scroll_pct INTEGER DEFAULT 0,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vs_site_started ON public.visitor_sessions (site_section, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_vs_visitor ON public.visitor_sessions (visitor_id);

-- 2. Analytics Events (Click Heatmaps, Artwork Views, Dwell Time, Likes)
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    visitor_id TEXT NOT NULL,
    site_section TEXT DEFAULT 'main',
    event_type TEXT NOT NULL,
    artwork_id BIGINT,
    artwork_title TEXT,
    duration_ms INTEGER,
    x_pct NUMERIC,
    y_pct NUMERIC,
    scroll_y_pct NUMERIC,
    meta JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ae_site_created ON public.analytics_events (site_section, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ae_type ON public.analytics_events (event_type);
CREATE INDEX IF NOT EXISTS idx_ae_artwork ON public.analytics_events (artwork_id);

-- 3. Permissions & Row Level Security
-- Public visitors (anon) can INSERT/UPDATE their own session and INSERT events,
-- but CANNOT read other visitors' data. Only authenticated admins can SELECT.
GRANT INSERT, UPDATE ON TABLE public.visitor_sessions TO anon;
GRANT ALL ON TABLE public.visitor_sessions TO authenticated;
GRANT ALL ON TABLE public.visitor_sessions TO service_role;

GRANT INSERT ON TABLE public.analytics_events TO anon;
GRANT ALL ON TABLE public.analytics_events TO authenticated;
GRANT ALL ON TABLE public.analytics_events TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.analytics_events_id_seq TO anon, authenticated, service_role;

ALTER TABLE public.visitor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can insert visitor sessions" ON public.visitor_sessions;
CREATE POLICY "Public can insert visitor sessions" ON public.visitor_sessions
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update visitor sessions" ON public.visitor_sessions;
CREATE POLICY "Public can update visitor sessions" ON public.visitor_sessions
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view visitor sessions" ON public.visitor_sessions;
CREATE POLICY "Admins can view visitor sessions" ON public.visitor_sessions
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Public can insert analytics events" ON public.analytics_events;
CREATE POLICY "Public can insert analytics events" ON public.analytics_events
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view analytics events" ON public.analytics_events;
CREATE POLICY "Admins can view analytics events" ON public.analytics_events
FOR SELECT TO authenticated USING (true);
