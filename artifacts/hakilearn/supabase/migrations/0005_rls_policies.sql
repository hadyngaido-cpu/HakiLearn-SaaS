-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0005: Row Level Security
-- =============================================================================
--
-- RLS is enabled and FORCED on every application table. Default posture is
-- deny: with RLS on and no matching policy, access is refused. Anonymous
-- callers match no policy anywhere and therefore have no access.
--
-- MODEL SUMMARY
--   platform_admin : full access to all six tables.
--   school_admin   : read schools they actively administer; read profiles of
--                    users with active membership in those schools; assign only
--                    teacher/learner within their schools (write rules below).
--   teacher        : read schools where they have active membership; read only
--                    their own profile (least privilege until class assignments).
--   learner        : read only their own profile.
--
-- Organization-wide read is NEVER a substitute for school-level authorization:
-- profile/school visibility for non-platform-admins is gated on school
-- membership/administration, not on shared organization_id.
--
-- Write authority for role assignments and memberships is deliberately NOT
-- granted to authenticated callers via table policies (no INSERT/UPDATE/DELETE
-- policies for them). All privileged mutation goes through the controlled RPCs
-- in migration 0007. Users therefore cannot self-assign roles, self-create
-- memberships, or reactivate their own membership through the table API.
-- =============================================================================

alter table public.organizations          enable row level security;
alter table public.schools                 enable row level security;
alter table public.user_profiles           enable row level security;
alter table public.roles                   enable row level security;
alter table public.user_role_assignments   enable row level security;
alter table public.school_memberships      enable row level security;

alter table public.organizations          force row level security;
alter table public.schools                 force row level security;
alter table public.user_profiles           force row level security;
alter table public.roles                   force row level security;
alter table public.user_role_assignments   force row level security;
alter table public.school_memberships      force row level security;

-- ===========================================================================
-- organizations
-- ===========================================================================
-- Platform admin: full access.
create policy organizations_platform_admin_all
  on public.organizations
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- School-scoped roles may READ the organization that owns a school they can
-- access (admin or member). This is read-only and does not grant school
-- authority by itself.
create policy organizations_scoped_read
  on public.organizations
  for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1
      from public.schools s
      where s.organization_id = organizations.id
        and s.deleted_at is null
        and (
          s.id in (select private.get_admin_school_ids())
          or s.id in (select private.get_user_school_ids())
        )
    )
  );

-- ===========================================================================
-- schools
-- ===========================================================================
-- Platform admin: full access.
create policy schools_platform_admin_all
  on public.schools
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- School admin: read schools they actively administer.
create policy schools_admin_read
  on public.schools
  for select
  to authenticated
  using (
    deleted_at is null
    and id in (select private.get_admin_school_ids())
  );

-- Teacher/learner (any member): read schools where they have active membership.
create policy schools_member_read
  on public.schools
  for select
  to authenticated
  using (
    deleted_at is null
    and id in (select private.get_user_school_ids())
  );

-- ===========================================================================
-- roles (static reference data)
-- ===========================================================================
-- Any authenticated user may read the closed role list; no one may modify it
-- through the API (no write policy → writes denied even to platform_admin via
-- table API; role set is fixed by migration).
create policy roles_authenticated_read
  on public.roles
  for select
  to authenticated
  using (true);

-- ===========================================================================
-- user_profiles
-- ===========================================================================
-- Platform admin: read all profiles.
create policy user_profiles_platform_admin_read
  on public.user_profiles
  for select
  to authenticated
  using (private.is_platform_admin());

-- Every authenticated user: read their own profile.
create policy user_profiles_self_read
  on public.user_profiles
  for select
  to authenticated
  using (id = auth.uid());

-- School admin: read profiles of users with active membership in a school they
-- actively administer. (Least privilege: NOT organization-wide.)
create policy user_profiles_school_admin_read
  on public.user_profiles
  for select
  to authenticated
  using (private.is_admin_for_users_school(id));

-- Self UPDATE: a user may update their own profile row. Which COLUMNS they may
-- actually change is restricted by column-level privileges (migration 0006):
-- only full_name and phone are grantable to authenticated; protected columns
-- (id, organization_id, email, is_active, audit fields, deleted_at) are not.
-- The WITH CHECK keeps the row owned by the same user and non-deleted.
create policy user_profiles_self_update
  on public.user_profiles
  for update
  to authenticated
  using (id = auth.uid() and deleted_at is null)
  with check (id = auth.uid() and deleted_at is null);

-- NOTE: no INSERT/DELETE policies for authenticated. Profile creation and
-- soft-delete/restore happen through controlled paths only.

-- ===========================================================================
-- user_role_assignments
-- ===========================================================================
-- Platform admin: full read (assignment/mutation is via RPC, but platform_admin
-- retains full read visibility here).
create policy ura_platform_admin_all
  on public.user_role_assignments
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- Self read: a user may see their own role assignments.
create policy ura_self_read
  on public.user_role_assignments
  for select
  to authenticated
  using (user_id = auth.uid());

-- School admin: read assignments scoped to schools they administer.
create policy ura_school_admin_read
  on public.user_role_assignments
  for select
  to authenticated
  using (
    school_id is not null
    and school_id in (select private.get_admin_school_ids())
  );

-- NO authenticated INSERT/UPDATE/DELETE policy (other than platform_admin's
-- ALL). This structurally prevents self-assignment, privilege escalation,
-- teacher/learner assigning roles, cross-school assignment, and school_admin
-- table-level writes. All legitimate assignment goes through assign_role() RPC.

-- ===========================================================================
-- school_memberships
-- ===========================================================================
-- Platform admin: full access.
create policy sm_platform_admin_all
  on public.school_memberships
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- Self read: a user may see their own membership rows.
create policy sm_self_read
  on public.school_memberships
  for select
  to authenticated
  using (user_id = auth.uid());

-- School admin: read memberships for schools they administer.
create policy sm_school_admin_read
  on public.school_memberships
  for select
  to authenticated
  using (school_id in (select private.get_admin_school_ids()));

-- NO authenticated INSERT/UPDATE/DELETE policy (other than platform_admin's
-- ALL). Users cannot create, reactivate, or modify their own membership. All
-- membership changes go through controlled RPCs.
