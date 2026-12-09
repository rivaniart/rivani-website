-- ==============================================================================
-- RIVANI FINE ART — TELEMETRY, FUNNELS & HEATMAP SCHEMA UPGRADE
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Extend visitor_sessions with funnel, attribution, diagnostics & exit status
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS visit_count INTEGER DEFAULT 1;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS ip_address TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS ip_timezone TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS timezone_mismatch BOOLEAN DEFAULT false;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS network_type TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS utm_source TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS utm_medium TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS utm_campaign TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS utm_content TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS fbclid TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS gclid TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS current_stage TEXT DEFAULT 'landing';
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS furthest_stage TEXT DEFAULT 'landing';
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS stage_durations JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS clicks_count INTEGER DEFAULT 0;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS last_field TEXT;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS skipped_fields JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS client_errors JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.visitor_sessions ADD COLUMN IF NOT EXISTS exit_status TEXT DEFAULT 'active';

CREATE INDEX IF NOT EXISTS idx_vs_furthest_stage ON public.visitor_sessions (furthest_stage);
CREATE INDEX IF NOT EXISTS idx_vs_exit_status ON public.visitor_sessions (exit_status);

-- 2. Extend analytics_events with stage & safe target label
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_stage TEXT;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS target_label TEXT;

CREATE INDEX IF NOT EXISTS idx_ae_stage ON public.analytics_events (event_stage);
