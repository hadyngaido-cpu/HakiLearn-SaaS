-- =============================================================================
-- TEST HARNESS ONLY — Supabase compatibility shim for local PostgreSQL
-- =============================================================================
--
-- This file is NOT a product migration and is NEVER applied to Supabase. It
-- recreates the minimum of the Supabase platform that the BP-002 migrations
-- depend on, so the exact production migration SQL can run and be tested
-- against a plain PostgreSQL 16 instance:
--
--   * auth schema + auth.users table (identity source of truth)
--   * auth.uid() and auth.role() resolved from request.jwt.* GUCs, exactly as
--     Supabase's GoTrue/PostgREST set them
--   * the anon / authenticated / service_role / authenticator roles
--
-- Development test fixtures remain separate from production migrations (see the
-- supabase/migrations directory, which contains only real schema).
-- =============================================================================

-- --- API roles (Supabase-provided in production) ----------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator noinherit login;
  end if;
end
$$;

grant anon, authenticated, service_role to authenticator;
grant usage on schema public to anon, authenticated, service_role;

-- --- auth schema + users table ----------------------------------------------
create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text
);

-- --- auth.uid() / auth.role() resolved from GUCs, as Supabase does ----------
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(
    current_setting('request.jwt.claim.sub', true),
    ''
  )::uuid;
$$;

create or replace function auth.role()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    'anon'
  );
$$;
