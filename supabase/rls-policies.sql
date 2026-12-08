-- Mani Beauty: database access rules (Row Level Security)
--
-- HOW THIS SITE USES THE DATABASE
-- Every read and write to these tables goes through the website's own server
-- (the Express API on AWS Lambda), which uses SUPABASE_SERVICE_ROLE_KEY.
-- The service role key bypasses Row Level Security, so the server keeps
-- working normally after this script runs.
--
-- The browser only uses the public "anon" key to log admins in. It never
-- reads tables directly. So nobody outside the server needs table access,
-- and this script locks the tables for everyone else:
--   * anon          = anyone on the internet holding the public key
--   * authenticated = anyone who is logged in to Supabase Auth
--
-- HOW TO RUN
-- Supabase dashboard > SQL Editor > New query > paste this file > Run.
-- It is safe to run more than once.

-- 1. Remove the old, too-open policies from earlier versions of this file.
drop policy if exists "allow_insert_bookings" on public.bookings;
drop policy if exists "admin_manage_bookings" on public.bookings;
drop policy if exists "allow_product_order_insert" on public.product_orders;
drop policy if exists "admin_manage_product_orders" on public.product_orders;
drop policy if exists "admin_manage_catalog" on public.catalog;

-- 2. Turn on Row Level Security. With RLS on and no policies, the public and
--    logged-in users can neither read nor change any row.
alter table if exists public.bookings       enable row level security;
alter table if exists public.product_orders enable row level security;
alter table if exists public.catalog        enable row level security;
alter table if exists public.audit_logs     enable row level security;

-- 3. Belt and braces: also take away the table permissions themselves.
revoke all on table public.bookings       from anon, authenticated;
revoke all on table public.product_orders from anon, authenticated;
revoke all on table public.catalog        from anon, authenticated;
revoke all on table public.audit_logs     from anon, authenticated;

-- 4. CHECK THE RESULT. Run these after the script.
--
-- 4a. Every row must show rls_enabled = true:
select tablename, rowsecurity as rls_enabled
from pg_tables
where schemaname = 'public'
  and tablename in ('bookings', 'product_orders', 'catalog', 'audit_logs');

-- 4b. Must return NO rows (no policies left that open these tables):
select tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('bookings', 'product_orders', 'catalog', 'audit_logs');

-- 4c. Storage: lists any rules that let the public upload, change or delete
--     files. Uploads go through the server, so ideally this returns NO rows.
--     The "media" bucket being public for READING images is expected and fine.
select policyname, roles, cmd
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL');
