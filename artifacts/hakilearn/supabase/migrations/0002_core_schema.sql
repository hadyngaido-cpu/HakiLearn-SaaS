-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0002: Core schema — six foundational entities
-- =============================================================================
--
-- Entities (public schema):
--   1. organizations
--   2. schools
--   3. user_profiles
--   4. roles
--   5. user_role_assignments
--   6. school_memberships
--
-- TENANCY MODEL
--   Tenancy keys are organization_id and school_id. There is NO tenant_id.
--   Every tenant-owned table carries organization_id. School-scoped tables also
--   carry school_id. Organization/school consistency is enforced declaratively
--   via composite foreign keys — a mismatched pair fails at write time; the
--   database never silently corrects it.
--
-- ROLE SCOPE MODEL
--   platform_admin : platform-scoped, school_id must be NULL
--   school_admin   : school-scoped, school_id required
--   teacher        : school-scoped, school_id required
--   learner        : school-scoped, school_id required
--   School authority is NEVER inferred from organization membership alone.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. organizations
-- -----------------------------------------------------------------------------
create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references auth.users (id) on delete set null,
  updated_by  uuid references auth.users (id) on delete set null,
  deleted_at  timestamptz,
  constraint organizations_name_not_blank check (length(btrim(name)) > 0),
  constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

comment on table public.organizations is
  'Top-level tenant. Every tenant-owned row references organizations.id via organization_id.';

-- Slug is unique among non-deleted organizations only (filtered unique index).
create unique index organizations_slug_active_key
  on public.organizations (slug)
  where deleted_at is null;

create index organizations_is_active_idx
  on public.organizations (is_active)
  where deleted_at is null;

-- Composite key target so child tables can enforce (id, organization_id)
-- pairs pointing back at the owning organization.
alter table public.organizations
  add constraint organizations_id_self_key unique (id);

-- -----------------------------------------------------------------------------
-- 2. schools
-- -----------------------------------------------------------------------------
create table public.schools (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  name             text not null,
  slug             text not null,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users (id) on delete set null,
  updated_by       uuid references auth.users (id) on delete set null,
  deleted_at       timestamptz,
  constraint schools_name_not_blank check (length(btrim(name)) > 0),
  constraint schools_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint schools_organization_fk
    foreign key (organization_id)
    references public.organizations (id)
    on delete restrict
);

comment on table public.schools is
  'A school belongs to exactly one organization. School-level authority is scoped here, never inferred from organization membership.';

-- Composite unique target: lets school-scoped children enforce that their
-- (school_id, organization_id) pair matches a real school in the same org.
alter table public.schools
  add constraint schools_id_organization_key unique (id, organization_id);

-- Slug unique per organization among non-deleted schools.
create unique index schools_org_slug_active_key
  on public.schools (organization_id, slug)
  where deleted_at is null;

create index schools_organization_id_idx
  on public.schools (organization_id)
  where deleted_at is null;

create index schools_is_active_idx
  on public.schools (is_active)
  where deleted_at is null;

-- -----------------------------------------------------------------------------
-- 3. user_profiles  (1:1 with auth.users)
-- -----------------------------------------------------------------------------
-- Supabase Auth (auth.users) is the source of truth for authentication
-- identity. Each profile row shares its primary key with the auth user.
-- email is system-managed and mirrors auth.users; it is never client-editable.
create table public.user_profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  organization_id  uuid not null references public.organizations (id) on delete restrict,
  full_name        text,
  email            text not null,
  phone            text,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users (id) on delete set null,
  updated_by       uuid references auth.users (id) on delete set null,
  deleted_at       timestamptz,
  constraint user_profiles_email_format
    check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

comment on table public.user_profiles is
  '1:1 with auth.users (shared PK). email is system-managed and mirrors auth.users. Only full_name and phone are user-editable.';

create index user_profiles_organization_id_idx
  on public.user_profiles (organization_id)
  where deleted_at is null;

create index user_profiles_is_active_idx
  on public.user_profiles (is_active)
  where deleted_at is null;

-- Composite unique target so role assignments / memberships can enforce that a
-- referenced user belongs to the expected organization.
alter table public.user_profiles
  add constraint user_profiles_id_organization_key unique (id, organization_id);

-- -----------------------------------------------------------------------------
-- 4. roles  (closed reference table — exactly four approved roles)
-- -----------------------------------------------------------------------------
create table public.roles (
  key         text primary key,
  description text not null,
  -- Scope discipline is encoded here and enforced on assignments below.
  is_platform_scoped boolean not null,
  constraint roles_key_approved
    check (key in ('platform_admin', 'school_admin', 'teacher', 'learner'))
);

comment on table public.roles is
  'Closed set of the four approved roles. platform_admin is platform-scoped (school_id NULL); the others are school-scoped (school_id required).';

insert into public.roles (key, description, is_platform_scoped) values
  ('platform_admin', 'Platform-wide administrator. school_id must be NULL.', true),
  ('school_admin',   'Administrator for a specific school. school_id required.', false),
  ('teacher',        'Teacher within a specific school. school_id required.', false),
  ('learner',        'Learner within a specific school. school_id required.', false);

-- -----------------------------------------------------------------------------
-- 5. user_role_assignments
-- -----------------------------------------------------------------------------
-- Binds a user to a role, optionally scoped to a school. Organization/school
-- consistency and role/scope discipline are enforced declaratively.
create table public.user_role_assignments (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  organization_id  uuid not null references public.organizations (id) on delete restrict,
  role_key         text not null references public.roles (key) on delete restrict,
  school_id        uuid,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users (id) on delete set null,
  updated_by       uuid references auth.users (id) on delete set null,
  deleted_at       timestamptz,

  -- School reference must belong to the same organization as the assignment.
  constraint ura_school_org_fk
    foreign key (school_id, organization_id)
    references public.schools (id, organization_id)
    on delete restrict,

  -- The assigned user's profile must belong to the same organization.
  constraint ura_user_org_fk
    foreign key (user_id, organization_id)
    references public.user_profiles (id, organization_id)
    on delete cascade,

  -- Scope discipline: platform_admin has NULL school_id; every other role
  -- requires a school_id. Enforced declaratively, independent of application.
  constraint ura_scope_discipline
    check (
      (role_key = 'platform_admin' and school_id is null)
      or (role_key <> 'platform_admin' and school_id is not null)
    )
);

comment on table public.user_role_assignments is
  'User→role bindings. platform_admin: school_id NULL. Other roles: school_id required and org-consistent via composite FK.';

-- One active assignment of a given role/scope per user (filtered unique).
-- Coalesce school_id so platform_admin (NULL school) also dedupes correctly.
create unique index ura_unique_active_assignment
  on public.user_role_assignments
     (user_id, role_key, coalesce(school_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where deleted_at is null and is_active = true;

create index ura_user_id_idx
  on public.user_role_assignments (user_id)
  where deleted_at is null;

create index ura_school_id_idx
  on public.user_role_assignments (school_id)
  where deleted_at is null;

create index ura_organization_id_idx
  on public.user_role_assignments (organization_id)
  where deleted_at is null;

create index ura_role_key_idx
  on public.user_role_assignments (role_key)
  where deleted_at is null;

-- -----------------------------------------------------------------------------
-- 6. school_memberships
-- -----------------------------------------------------------------------------
-- Records that a user is a member of a school. Access to a school requires an
-- active, non-deleted membership row here. Inactive or soft-deleted memberships
-- grant NO access.
create table public.school_memberships (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  organization_id  uuid not null references public.organizations (id) on delete restrict,
  school_id        uuid not null,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users (id) on delete set null,
  updated_by       uuid references auth.users (id) on delete set null,
  deleted_at       timestamptz,

  -- (school_id, organization_id) must resolve to a real school in that org.
  -- A mismatched organization_id fails; it is never silently corrected.
  constraint sm_school_org_fk
    foreign key (school_id, organization_id)
    references public.schools (id, organization_id)
    on delete restrict,

  -- Membership user must belong to the same organization.
  constraint sm_user_org_fk
    foreign key (user_id, organization_id)
    references public.user_profiles (id, organization_id)
    on delete cascade
);

comment on table public.school_memberships is
  'User↔school membership. (school_id, organization_id) must match schools via composite FK. Only active, non-deleted rows grant access.';

-- One active membership per (user, school).
create unique index sm_unique_active_membership
  on public.school_memberships (user_id, school_id)
  where deleted_at is null and is_active = true;

create index sm_user_id_idx
  on public.school_memberships (user_id)
  where deleted_at is null;

create index sm_school_id_idx
  on public.school_memberships (school_id)
  where deleted_at is null;

create index sm_organization_id_idx
  on public.school_memberships (organization_id)
  where deleted_at is null;

-- Composite unique target so future school-scoped children can enforce
-- (school_id, organization_id) membership consistency if needed.
alter table public.school_memberships
  add constraint sm_id_organization_key unique (id, organization_id);
