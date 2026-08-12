-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0003: updated_at / audit triggers
-- =============================================================================
--
-- Attach private.set_audit_fields() to every application table so that
-- created_at/updated_at/created_by/updated_by are always managed by the
-- database, never by the client. Combined with column-level privileges
-- (migration 0006) this makes the audit columns tamper-resistant.
--
-- roles is a static reference table with no audit columns, so it has no trigger.
-- =============================================================================

create trigger organizations_set_audit
  before insert or update on public.organizations
  for each row execute function private.set_audit_fields();

create trigger schools_set_audit
  before insert or update on public.schools
  for each row execute function private.set_audit_fields();

create trigger user_profiles_set_audit
  before insert or update on public.user_profiles
  for each row execute function private.set_audit_fields();

create trigger user_role_assignments_set_audit
  before insert or update on public.user_role_assignments
  for each row execute function private.set_audit_fields();

create trigger school_memberships_set_audit
  before insert or update on public.school_memberships
  for each row execute function private.set_audit_fields();
