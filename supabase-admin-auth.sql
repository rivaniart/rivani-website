-- ==============================================================================
-- RIVANI FINE ART — PRIVATE ADMIN ACCESS CONTROL & RECYCLE BIN SCHEMA
-- Run this in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Add Recycle Bin metadata columns to artworks
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS deleted_by TEXT;

-- 2. Create admin_users allow-list table (Private to authenticated admins only)
CREATE TABLE IF NOT EXISTS public.admin_users (
    email TEXT PRIMARY KEY,
    display_name TEXT,
    role TEXT NOT NULL DEFAULT 'curator' CHECK (role IN ('master_admin', 'curator')),
    active BOOLEAN NOT NULL DEFAULT true,
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Master Admin accounts (update emails if needed)
INSERT INTO public.admin_users (email, display_name, role, active, created_by)
VALUES
  ('artadmin@rivaniart.com', 'Rivani Master Admin', 'master_admin', true, 'system'),
  ('admin@rivaniart.com', 'Rivani Master Admin', 'master_admin', true, 'system'),
  ('newvoices@rivaniart.com', 'New Voices Master Admin', 'master_admin', true, 'system')
ON CONFLICT (email) DO UPDATE SET role = 'master_admin', active = true;

-- 3. Strict Privacy & Row Level Security on admin_users (ZERO anon access)
REVOKE ALL ON TABLE public.admin_users FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_users TO authenticated;
GRANT ALL ON TABLE public.admin_users TO service_role;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current JWT belongs to an active master_admin
CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
      AND role = 'master_admin'
      AND active = true
  );
$$;

-- Helper function to check if current JWT belongs to any active admin/curator
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
      AND active = true
  );
$$;

-- Admins can read their own row; Master Admins can read all rows
DROP POLICY IF EXISTS "Admins can read own or all if master" ON public.admin_users;
CREATE POLICY "Admins can read own or all if master" ON public.admin_users
FOR SELECT TO authenticated
USING (
  lower(email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  OR public.is_master_admin()
);

-- Only Master Admin can add/update/remove admin users
DROP POLICY IF EXISTS "Master admin can manage admin_users" ON public.admin_users;
CREATE POLICY "Master admin can manage admin_users" ON public.admin_users
FOR ALL TO authenticated
USING (public.is_master_admin())
WITH CHECK (public.is_master_admin());

-- 4. Enforce Recycle Bin rules on artworks at the Database level:
--    - Public can view only published (non-deleted) artworks
--    - Active admins can view, insert, and update (including soft-delete to 'deleted')
--    - ONLY Master Admin can execute permanent DELETE
DROP POLICY IF EXISTS "Allow select for all" ON public.artworks;
DROP POLICY IF EXISTS "Public can view published artworks" ON public.artworks;
CREATE POLICY "Public can view published artworks" ON public.artworks
FOR SELECT
USING ((status = 'published') OR public.is_active_admin());

DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.artworks;
DROP POLICY IF EXISTS "Admins can insert artworks" ON public.artworks;
CREATE POLICY "Admins can insert artworks" ON public.artworks
FOR INSERT TO authenticated
WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admins can update artworks" ON public.artworks;
CREATE POLICY "Admins can update artworks" ON public.artworks
FOR UPDATE TO authenticated
USING (public.is_active_admin())
WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Admins can delete artworks" ON public.artworks;
DROP POLICY IF EXISTS "Only master admin can permanently delete artworks" ON public.artworks;
CREATE POLICY "Only master admin can permanently delete artworks" ON public.artworks
FOR DELETE TO authenticated
USING (public.is_master_admin());
