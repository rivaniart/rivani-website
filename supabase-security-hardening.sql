-- ==============================================================================
-- RIVANI FINE ART — SECURITY & RLS HARDENING MIGRATION
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- Requires public.is_active_admin() and public.is_master_admin() from supabase-admin-auth.sql
-- ==============================================================================

-- 1. Analytics: Only active allow-listed admins can read visitor_sessions & analytics_events
DROP POLICY IF EXISTS "Admins can view visitor sessions" ON public.visitor_sessions;
CREATE POLICY "Admins can view visitor sessions" ON public.visitor_sessions
FOR SELECT TO authenticated
USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admins can view analytics events" ON public.analytics_events;
CREATE POLICY "Admins can view analytics events" ON public.analytics_events
FOR SELECT TO authenticated
USING (public.is_active_admin());

-- 2. Newsletter Subscribers: Only active allow-listed admins can view/manage subscribers
DROP POLICY IF EXISTS "Admins can view subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Admins can view subscribers" ON public.newsletter_subscribers
FOR SELECT TO authenticated
USING (public.is_active_admin());

DROP POLICY IF EXISTS "Admins can manage subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Admins can manage subscribers" ON public.newsletter_subscribers
FOR DELETE TO authenticated
USING (public.is_master_admin());

-- 3. Site Settings: Public can read, ONLY active allow-listed admins can modify
DROP POLICY IF EXISTS "Admins can update site settings" ON public.site_settings;
CREATE POLICY "Admins can update site settings" ON public.site_settings
FOR ALL TO authenticated
USING (public.is_active_admin())
WITH CHECK (public.is_active_admin());

-- 4. Storage (artwork-images): Public can view, active admins can upload/update, ONLY master_admin can delete
DROP POLICY IF EXISTS "Admins can upload artwork images" ON storage.objects;
CREATE POLICY "Admins can upload artwork images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'artwork-images' AND public.is_active_admin());

DROP POLICY IF EXISTS "Admins can update artwork images" ON storage.objects;
CREATE POLICY "Admins can update artwork images" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'artwork-images' AND public.is_active_admin());

DROP POLICY IF EXISTS "Admins can delete artwork images" ON storage.objects;
CREATE POLICY "Admins can delete artwork images" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'artwork-images' AND public.is_master_admin());
