-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0001: Extensions and shared utility functions
-- =============================================================================
--
-- This migration establishes prerequisites shared by every later migration:
--   * pgcrypto for gen_random_uuid()
--   * a private schema for internal helpers that must never be exposed via the
--     PostgREST API
--   * the updated_at / audit trigger function used by every application table
--
-- SECURITY NOTE
--   All helper objects that participate in authorization live in the `private`
--   schema. `private` is NOT added to the PostgREST `search_path`, so its
--   objects are not reachable through the anon/authenticated API. RLS policies
--   and triggers reference them explicitly by qualified name.
-- =============================================================================

create extension if not exists pgcrypto;

-- Private schema: never exposed through PostgREST. Holds SECURITY DEFINER
-- helpers and trigger functions used by policies.
create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

-- -----------------------------------------------------------------------------
-- Audit trigger: manages created_at/updated_at/created_by/updated_by.
--
-- Client-supplied values for these columns are always ignored. On INSERT all
-- four are set from now() and auth.uid(); on UPDATE created_* are preserved and
-- updated_* are refreshed. This is the single enforcement point for audit
-- integrity — the columns are additionally locked down with column privileges.
-- -----------------------------------------------------------------------------
create or replace function private.set_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT') then
    new.created_at := now();
    new.updated_at := now();
    new.created_by := auth.uid();
    new.updated_by := auth.uid();
  elsif (tg_op = 'UPDATE') then
    -- Preserve original creation metadata regardless of what the client sent.
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

comment on function private.set_audit_fields() is
  'Trigger function: forces created_at/updated_at/created_by/updated_by from now() and auth.uid(); ignores client-supplied audit values.';

-- Trigger functions are invoked by the trigger machinery, never called directly.
-- Strip the PUBLIC default EXECUTE so no API role can invoke it directly.
revoke all on function private.set_audit_fields() from public, anon, authenticated;
