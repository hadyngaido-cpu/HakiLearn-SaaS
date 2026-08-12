-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0004: Authorization helper functions (for RLS policies)
-- =============================================================================
--
-- These helpers make RLS policies readable and performant. Every one:
--   * lives in the `private` schema (never exposed via PostgREST)
--   * is SECURITY DEFINER with a pinned, empty search_path
--   * reads authorization state ONLY from real assignment/membership rows,
--     never from client-supplied GUC/session flags
--   * treats inactive or soft-deleted rows as granting no authority
--
-- WHY SECURITY DEFINER: RLS policies on user_role_assignments /
-- school_memberships would otherwise recurse when a policy needs to read those
-- same tables to decide access. Reading them inside a definer function with a
-- pinned search_path breaks the recursion while keeping the tables locked down.
--
-- Only helpers actually referenced by policies or RPCs are defined here — no
-- dead authorization helpers.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- is_platform_admin() — caller holds an active platform_admin assignment.
-- -----------------------------------------------------------------------------
create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role_key = 'platform_admin'
      and ura.is_active = true
      and ura.deleted_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- has_role(text) — caller holds the named active role in any scope.
-- -----------------------------------------------------------------------------
create or replace function private.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role_key = p_role
      and ura.is_active = true
      and ura.deleted_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- has_role_in_org(text, uuid) — caller holds the named active role in an org.
-- -----------------------------------------------------------------------------
create or replace function private.has_role_in_org(p_role text, p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role_key = p_role
      and ura.organization_id = p_org
      and ura.is_active = true
      and ura.deleted_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- has_role_in_school(text, uuid) — caller holds the named active role scoped
-- to a specific school.
-- -----------------------------------------------------------------------------
create or replace function private.has_role_in_school(p_role text, p_school uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role_key = p_role
      and ura.school_id = p_school
      and ura.is_active = true
      and ura.deleted_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- is_school_admin_for_school(uuid) — caller actively administers this school.
-- -----------------------------------------------------------------------------
create or replace function private.is_school_admin_for_school(p_school uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role_in_school('school_admin', p_school);
$$;

-- -----------------------------------------------------------------------------
-- get_user_organization_ids() — organizations where the caller holds any active
-- role assignment. Used by org-level read policies.
-- -----------------------------------------------------------------------------
create or replace function private.get_user_organization_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct ura.organization_id
  from public.user_role_assignments ura
  where ura.user_id = auth.uid()
    and ura.is_active = true
    and ura.deleted_at is null;
$$;

-- -----------------------------------------------------------------------------
-- get_user_school_ids() — schools the caller may access. A school is accessible
-- when the caller has an ACTIVE, non-deleted membership in it (inactive or
-- soft-deleted memberships grant nothing). This is the single definition of
-- "school access" used across policies.
-- -----------------------------------------------------------------------------
create or replace function private.get_user_school_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct sm.school_id
  from public.school_memberships sm
  where sm.user_id = auth.uid()
    and sm.is_active = true
    and sm.deleted_at is null;
$$;

-- -----------------------------------------------------------------------------
-- get_admin_school_ids() — schools the caller actively administers as
-- school_admin. Used to authorize school_admin reads/writes.
-- -----------------------------------------------------------------------------
create or replace function private.get_admin_school_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct ura.school_id
  from public.user_role_assignments ura
  where ura.user_id = auth.uid()
    and ura.role_key = 'school_admin'
    and ura.school_id is not null
    and ura.is_active = true
    and ura.deleted_at is null;
$$;

-- -----------------------------------------------------------------------------
-- is_admin_for_users_school(uuid) — caller is platform_admin, OR is a
-- school_admin for at least one school in which the target user has an ACTIVE
-- membership. Basis for school_admin access to profiles.
-- -----------------------------------------------------------------------------
create or replace function private.is_admin_for_users_school(p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.is_platform_admin()
    or exists (
      select 1
      from public.school_memberships sm
      where sm.user_id = p_target
        and sm.is_active = true
        and sm.deleted_at is null
        and sm.school_id in (select private.get_admin_school_ids())
    );
$$;

-- EXECUTE MODEL
--   These helpers are referenced INSIDE RLS policies. PostgreSQL evaluates a
--   policy expression with the privileges of the querying role, so the
--   `authenticated` role must be able to EXECUTE them. They remain safe from
--   direct API/RPC invocation because they live in the `private` schema, which
--   is NOT in PostgREST's exposed schema list — there is no URL that reaches
--   them. `anon` and PUBLIC get nothing.
--
--   We first strip PUBLIC/anon defaults, then grant EXECUTE to authenticated
--   only. Schema-level USAGE on `private` stays revoked for anon and is granted
--   to authenticated ONLY so policy evaluation can resolve the qualified names;
--   without table/function-in-schema exposure via PostgREST this grants no API
--   surface.
grant usage on schema private to authenticated;

revoke all on function private.is_platform_admin() from public, anon;
revoke all on function private.has_role(text) from public, anon;
revoke all on function private.has_role_in_org(text, uuid) from public, anon;
revoke all on function private.has_role_in_school(text, uuid) from public, anon;
revoke all on function private.is_school_admin_for_school(uuid) from public, anon;
revoke all on function private.get_user_organization_ids() from public, anon;
revoke all on function private.get_user_school_ids() from public, anon;
revoke all on function private.get_admin_school_ids() from public, anon;
revoke all on function private.is_admin_for_users_school(uuid) from public, anon;

grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.has_role(text) to authenticated;
grant execute on function private.has_role_in_org(text, uuid) to authenticated;
grant execute on function private.has_role_in_school(text, uuid) to authenticated;
grant execute on function private.is_school_admin_for_school(uuid) to authenticated;
grant execute on function private.get_user_organization_ids() to authenticated;
grant execute on function private.get_user_school_ids() to authenticated;
grant execute on function private.get_admin_school_ids() to authenticated;
grant execute on function private.is_admin_for_users_school(uuid) to authenticated;
