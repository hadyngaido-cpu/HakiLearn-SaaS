-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0007: Controlled RPC functions (privileged mutation surface)
-- =============================================================================
--
-- All privileged mutations — role assignment/revocation, membership
-- management, active-status changes, soft-delete/restore — flow through these
-- SECURITY DEFINER functions. Each function:
--   * has a pinned, empty search_path
--   * independently validates auth.uid() (rejects anon)
--   * independently validates the CALLER's authorization from real assignment/
--     membership rows (never from client GUC/session flags)
--   * validates target existence
--   * exposes only the minimum operation; no broad data-return helpers
--   * NEVER issues DISABLE TRIGGER / ENABLE TRIGGER
--
-- These live in `public` so authenticated callers can invoke them via
-- PostgREST RPC, but EXECUTE is granted narrowly (migration 0008) and each
-- function re-checks authorization internally. anon is denied everywhere.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- assign_role(target_user_id, role_key, school_id)
--
-- Rules enforced:
--   * caller must be authenticated
--   * caller may not assign a role to themselves (no self-assignment)
--   * platform_admin: may assign any of the four roles
--   * school_admin: may assign ONLY teacher/learner, ONLY within a school they
--     actively administer; may NOT assign school_admin or platform_admin
--   * teacher/learner: may not assign any role
--   * target must have an ACTIVE membership in the target school (school-scoped
--     roles); a role cannot be granted to a user without active membership
--   * platform_admin role: school_id must be NULL; other roles: school_id
--     required and org-consistent (enforced additionally by table constraints)
-- ---------------------------------------------------------------------------
create or replace function public.assign_role(
  target_user_id uuid,
  p_role_key text,
  p_school_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_org uuid;
  v_is_platform_admin boolean;
  v_assignment_id uuid;
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- No self role assignment.
  if target_user_id = v_caller then
    raise exception 'cannot assign a role to yourself' using errcode = '42501';
  end if;

  if p_role_key not in ('platform_admin', 'school_admin', 'teacher', 'learner') then
    raise exception 'unknown role %', p_role_key using errcode = '22023';
  end if;

  v_is_platform_admin := private.is_platform_admin();

  -- Scope discipline pre-check (table constraint enforces too).
  if p_role_key = 'platform_admin' and p_school_id is not null then
    raise exception 'platform_admin must have NULL school_id' using errcode = '22023';
  end if;
  if p_role_key <> 'platform_admin' and p_school_id is null then
    raise exception 'role % requires a school_id', p_role_key using errcode = '22023';
  end if;

  if v_is_platform_admin then
    -- Platform admin may assign any role.
    null;
  else
    -- Only school_admin can assign, and only teacher/learner within their school.
    if p_role_key in ('platform_admin', 'school_admin') then
      raise exception 'insufficient privilege to assign role %', p_role_key
        using errcode = '42501';
    end if;
    if not private.is_school_admin_for_school(p_school_id) then
      raise exception 'not a school_admin for the target school'
        using errcode = '42501';
    end if;
  end if;

  -- Determine the organization: for school-scoped roles, derive from the school
  -- so the composite FK stays consistent; for platform_admin, derive from the
  -- target user's profile.
  if p_role_key = 'platform_admin' then
    select up.organization_id into v_org
    from public.user_profiles up
    where up.id = target_user_id and up.deleted_at is null;
    if v_org is null then
      raise exception 'target user profile not found' using errcode = 'P0002';
    end if;
  else
    select s.organization_id into v_org
    from public.schools s
    where s.id = p_school_id and s.deleted_at is null;
    if v_org is null then
      raise exception 'target school not found' using errcode = 'P0002';
    end if;

    -- Target must have an ACTIVE membership in the target school.
    if not exists (
      select 1 from public.school_memberships sm
      where sm.user_id = target_user_id
        and sm.school_id = p_school_id
        and sm.is_active = true
        and sm.deleted_at is null
    ) then
      raise exception 'target user has no active membership in the target school'
        using errcode = '42501';
    end if;
  end if;

  insert into public.user_role_assignments
    (user_id, organization_id, role_key, school_id, is_active)
  values
    (target_user_id, v_org, p_role_key, p_school_id, true)
  returning id into v_assignment_id;

  return v_assignment_id;
end;
$$;

comment on function public.assign_role(uuid, text, uuid) is
  'Controlled role assignment. No self-assignment; platform_admin assigns any role; school_admin assigns only teacher/learner within schools they administer; target needs active membership.';

-- ---------------------------------------------------------------------------
-- revoke_role(assignment_id) — deactivate an existing assignment.
-- Same authority model as assign_role for the assignment's scope.
-- ---------------------------------------------------------------------------
create or replace function public.revoke_role(assignment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_row public.user_role_assignments%rowtype;
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_row
  from public.user_role_assignments
  where id = assignment_id and deleted_at is null;

  if not found then
    raise exception 'assignment not found' using errcode = 'P0002';
  end if;

  if v_row.user_id = v_caller then
    raise exception 'cannot revoke your own role' using errcode = '42501';
  end if;

  if private.is_platform_admin() then
    null;
  else
    if v_row.role_key in ('platform_admin', 'school_admin') then
      raise exception 'insufficient privilege' using errcode = '42501';
    end if;
    if v_row.school_id is null
       or not private.is_school_admin_for_school(v_row.school_id) then
      raise exception 'not a school_admin for that scope' using errcode = '42501';
    end if;
  end if;

  update public.user_role_assignments
  set is_active = false, deleted_at = now()
  where id = assignment_id;
end;
$$;

comment on function public.revoke_role(uuid) is
  'Controlled role revocation (soft). No self-revoke; school_admin limited to teacher/learner in schools they administer.';

-- ---------------------------------------------------------------------------
-- add_school_membership(target_user_id, school_id)
--
-- Users may NOT create their own membership. Only platform_admin, or a
-- school_admin for that school, may add a membership. Organization is derived
-- from the school so the composite FK stays consistent (mismatch impossible).
-- ---------------------------------------------------------------------------
create or replace function public.add_school_membership(
  target_user_id uuid,
  p_school_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_org uuid;
  v_membership_id uuid;
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Users may not create their own membership.
  if target_user_id = v_caller and not private.is_platform_admin() then
    raise exception 'cannot create your own membership' using errcode = '42501';
  end if;

  if not (private.is_platform_admin() or private.is_school_admin_for_school(p_school_id)) then
    raise exception 'insufficient privilege for target school' using errcode = '42501';
  end if;

  select s.organization_id into v_org
  from public.schools s
  where s.id = p_school_id and s.deleted_at is null;
  if v_org is null then
    raise exception 'target school not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.user_profiles up
    where up.id = target_user_id
      and up.organization_id = v_org
      and up.deleted_at is null
  ) then
    raise exception 'target user not found in the school''s organization'
      using errcode = '42501';
  end if;

  insert into public.school_memberships
    (user_id, organization_id, school_id, is_active)
  values
    (target_user_id, v_org, p_school_id, true)
  returning id into v_membership_id;

  return v_membership_id;
end;
$$;

comment on function public.add_school_membership(uuid, uuid) is
  'Controlled membership creation. No self-membership; only platform_admin or school_admin for the school. Org derived from school.';

-- ---------------------------------------------------------------------------
-- set_membership_active(membership_id, new_status)
--
-- Users may not reactivate/modify their own membership. Only platform_admin, or
-- a school_admin for the membership's school, may change its active state.
-- ---------------------------------------------------------------------------
create or replace function public.set_membership_active(
  membership_id uuid,
  new_status boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_row public.school_memberships%rowtype;
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select * into v_row
  from public.school_memberships
  where id = membership_id and deleted_at is null;

  if not found then
    raise exception 'membership not found' using errcode = 'P0002';
  end if;

  -- Users may not reactivate or update their own membership.
  if v_row.user_id = v_caller and not private.is_platform_admin() then
    raise exception 'cannot modify your own membership' using errcode = '42501';
  end if;

  if not (private.is_platform_admin() or private.is_school_admin_for_school(v_row.school_id)) then
    raise exception 'insufficient privilege for that school' using errcode = '42501';
  end if;

  update public.school_memberships
  set is_active = new_status
  where id = membership_id;
end;
$$;

comment on function public.set_membership_active(uuid, boolean) is
  'Controlled membership activation toggle. No self-modification; only platform_admin or school_admin for the school.';

-- ---------------------------------------------------------------------------
-- set_user_active_status(target_user_id, new_status)
--
--   * platform_admin may change any user's status
--   * school_admin may change status only for users with active membership in a
--     school they actively administer
--   * non-platform admins may not change their own status
--   * (there is no direct authenticated UPDATE on is_active — see 0006)
-- ---------------------------------------------------------------------------
create or replace function public.set_user_active_status(
  target_user_id uuid,
  new_status boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_is_platform_admin boolean;
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_is_platform_admin := private.is_platform_admin();

  -- Non-platform admins may not change their own status.
  if target_user_id = v_caller and not v_is_platform_admin then
    raise exception 'cannot change your own active status' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.user_profiles up
    where up.id = target_user_id and up.deleted_at is null
  ) then
    raise exception 'target user not found' using errcode = 'P0002';
  end if;

  if v_is_platform_admin then
    null;
  elsif private.is_admin_for_users_school(target_user_id) then
    -- school_admin for a school where the target has active membership.
    null;
  else
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;

  update public.user_profiles
  set is_active = new_status
  where id = target_user_id;
end;
$$;

comment on function public.set_user_active_status(uuid, boolean) is
  'Controlled is_active toggle. platform_admin any user; school_admin only users active in schools they administer; no self-change for non-platform admins.';

-- ---------------------------------------------------------------------------
-- soft_delete_user_profile(target_user_id) — platform_admin only, not self.
-- ---------------------------------------------------------------------------
create or replace function public.soft_delete_user_profile(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_platform_admin() then
    raise exception 'only platform_admin may soft-delete profiles'
      using errcode = '42501';
  end if;

  -- Users may not soft-delete themselves.
  if target_user_id = v_caller then
    raise exception 'cannot soft-delete yourself' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.user_profiles up
    where up.id = target_user_id and up.deleted_at is null
  ) then
    raise exception 'target profile not found or already deleted'
      using errcode = 'P0002';
  end if;

  update public.user_profiles
  set deleted_at = now(), is_active = false
  where id = target_user_id;
end;
$$;

comment on function public.soft_delete_user_profile(uuid) is
  'platform_admin-only soft delete of a profile; cannot target self; validates existence.';

-- ---------------------------------------------------------------------------
-- restore_user_profile(target_user_id) — platform_admin only.
-- ---------------------------------------------------------------------------
create or replace function public.restore_user_profile(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
begin
  if v_caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if not private.is_platform_admin() then
    raise exception 'only platform_admin may restore profiles'
      using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.user_profiles up
    where up.id = target_user_id and up.deleted_at is not null
  ) then
    raise exception 'target profile not found or not deleted'
      using errcode = 'P0002';
  end if;

  update public.user_profiles
  set deleted_at = null, is_active = true
  where id = target_user_id;
end;
$$;

comment on function public.restore_user_profile(uuid) is
  'platform_admin-only restore of a soft-deleted profile; validates prior deletion.';
