-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0006: Column-level privileges
-- =============================================================================
--
-- RLS decides WHICH ROWS a caller may touch. Column privileges decide WHICH
-- COLUMNS a caller may write. Together they enforce protected-column rules even
-- for platform_admin using the ordinary table API: privileged column changes
-- must go through the controlled RPCs, not a direct UPDATE.
--
-- Strategy
--   * Revoke all default table privileges from anon and authenticated first.
--   * Grant SELECT where reads are appropriate (RLS still filters rows).
--   * Grant UPDATE only on the columns a role may edit.
--   * INSERT/DELETE are never granted to anon/authenticated on these tables;
--     all creation and deletion flows through RPCs / migrations.
--
-- Note: `authenticated` and `anon` are the standard Supabase API roles. RPC
-- SECURITY DEFINER functions run as their owner and bypass these grants for the
-- specific, audited operations they expose.
-- =============================================================================

-- Start from a clean slate for the API roles on every application table.
revoke all on public.organizations        from anon, authenticated;
revoke all on public.schools               from anon, authenticated;
revoke all on public.user_profiles         from anon, authenticated;
revoke all on public.roles                 from anon, authenticated;
revoke all on public.user_role_assignments from anon, authenticated;
revoke all on public.school_memberships    from anon, authenticated;

-- ---------------------------------------------------------------------------
-- roles: read-only reference data for authenticated users.
-- ---------------------------------------------------------------------------
grant select on public.roles to authenticated;

-- ---------------------------------------------------------------------------
-- organizations: SELECT for authenticated (RLS restricts rows). All writes for
-- platform_admin flow through RLS ALL policy + these grants; we grant the write
-- verbs but rely on RLS to restrict them to platform_admin. Audit columns are
-- managed by trigger and are NOT granted for UPDATE.
-- ---------------------------------------------------------------------------
grant select on public.organizations to authenticated;
grant insert (name, slug, is_active) on public.organizations to authenticated;
grant update (name, slug, is_active, deleted_at) on public.organizations to authenticated;

-- ---------------------------------------------------------------------------
-- schools: SELECT for authenticated (RLS restricts rows). Writes gated to
-- platform_admin by RLS. Audit columns not grantable.
-- ---------------------------------------------------------------------------
grant select on public.schools to authenticated;
grant insert (organization_id, name, slug, is_active) on public.schools to authenticated;
grant update (name, slug, is_active, deleted_at) on public.schools to authenticated;

-- ---------------------------------------------------------------------------
-- user_profiles: the central protected table.
--
-- Ordinary authenticated users may UPDATE ONLY full_name and phone. Every other
-- column is protected:
--   id, organization_id, email, is_active, created_at, updated_at,
--   created_by, updated_by, deleted_at
-- None of those appear in the UPDATE grant, so a direct authenticated UPDATE of
-- them is rejected by PostgreSQL BEFORE any RLS/trigger runs — this holds even
-- for platform_admin via the table API. Changing is_active goes through
-- set_user_active_status(); soft-delete/restore through the profile RPCs;
-- email is system-managed via auth.users mirroring.
--
-- SELECT is granted (RLS restricts to self / admin-visible rows). INSERT is not
-- granted: profile provisioning is a controlled/administrative concern.
-- ---------------------------------------------------------------------------
grant select on public.user_profiles to authenticated;
grant update (full_name, phone) on public.user_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- user_role_assignments: SELECT only for authenticated. No column-level
-- INSERT/UPDATE grants — assignment happens exclusively through assign_role()
-- and revoke_role() RPCs. platform_admin's RLS ALL policy plus these (absent)
-- grants means even platform_admin uses the RPC path for correctness; direct
-- writes are structurally unavailable to authenticated because no write columns
-- are granted.
-- ---------------------------------------------------------------------------
grant select on public.user_role_assignments to authenticated;

-- ---------------------------------------------------------------------------
-- school_memberships: SELECT only for authenticated. No write grants — all
-- membership mutation flows through controlled RPCs. Users cannot create,
-- reactivate, or modify their own membership through the table API.
-- ---------------------------------------------------------------------------
grant select on public.school_memberships to authenticated;
