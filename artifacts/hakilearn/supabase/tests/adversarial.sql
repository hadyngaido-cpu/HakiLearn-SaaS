-- =============================================================================
-- Build Pack 002 — Adversarial database tests (cases A–AG)
-- =============================================================================
--
-- Runs entirely inside one transaction that is rolled back by the runner. Each
-- assertion switches identity the way Supabase does — SET LOCAL ROLE + the
-- request.jwt.claim.* GUCs — then asserts allowed/denied behavior.
--
-- Helpers:
--   as_user(uuid)  : become authenticated as a specific user
--   as_anon()      : become anonymous
--   reset_auth()   : return to the owner role
--   assert(bool,text)         : pass/fail a boolean
--   assert_denied_write(...)  : assert a write is blocked (0 rows or error)
--
-- A test PASSES silently; a FAIL raises an exception, which fails the runner.
-- =============================================================================

\set ON_ERROR_STOP on
\timing off
set client_min_messages = warning;

begin;

-- --- assertion plumbing (test-scope only) -----------------------------------
create or replace function pg_temp.assert(cond boolean, label text)
returns void language plpgsql as $$
begin
  if cond is not true then
    raise exception 'ASSERT FAILED: %', label;
  end if;
  raise notice 'PASS: %', label;
end $$;

create or replace function pg_temp.as_user(u uuid)
returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
end $$;

create or replace function pg_temp.as_anon()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  perform set_config('role', 'anon', true);
end $$;

create or replace function pg_temp.reset_auth()
returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
end $$;

-- Identity UUIDs
\set PADMIN   '''00000000-0000-0000-0000-00000000f0f0'''
\set ADMIN_A  '''00000000-0000-0000-0000-00000000a1a1'''
\set ADMIN_B  '''00000000-0000-0000-0000-00000000a2a2'''
\set TEACH_A  '''00000000-0000-0000-0000-00000000c1c1'''
\set TEACH_B  '''00000000-0000-0000-0000-00000000c2c2'''
\set LEARN_A  '''00000000-0000-0000-0000-00000000e1e1'''
\set LEARN_B  '''00000000-0000-0000-0000-00000000e2e2'''
\set INACT    '''00000000-0000-0000-0000-00000000b8b8'''
\set DELD     '''00000000-0000-0000-0000-00000000d9d9'''
\set SCHOOL1  '''00000000-0000-0000-0000-00000000001a'''
\set SCHOOL2  '''00000000-0000-0000-0000-00000000001b'''
\set SCHOOL3  '''00000000-0000-0000-0000-00000000002c'''
\set ORG1     '''00000000-0000-0000-0000-000000000011'''
\set ORG2     '''00000000-0000-0000-0000-000000000022'''

-- ===========================================================================
-- A. School Admin A cannot read School B (School 2/3) without assignment.
-- ===========================================================================
select pg_temp.as_user(:ADMIN_A::uuid);
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL1::uuid) = 1,
  'A.1 school_admin A reads own school (School 1)');
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL2::uuid) = 0,
  'A.2 school_admin A cannot read School 2 (no assignment)');
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL3::uuid) = 0,
  'A.3 school_admin A cannot read School 3 (other org)');

-- ===========================================================================
-- B. Teacher A cannot access another school in same org without membership.
-- ===========================================================================
select pg_temp.as_user(:TEACH_A::uuid);
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL1::uuid) = 1,
  'B.1 teacher A reads own school (member)');
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL2::uuid) = 0,
  'B.2 teacher A cannot access School 2 same org (no membership)');

-- ===========================================================================
-- C. Teacher A cannot access another organization.
-- ===========================================================================
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL3::uuid) = 0,
  'C.1 teacher A cannot access School 3 (other org)');
select pg_temp.assert(
  (select count(*) from public.organizations where id = :ORG2::uuid) = 0,
  'C.2 teacher A cannot read Org 2');

-- ===========================================================================
-- D. Learner A can read only their own profile.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
select pg_temp.assert(
  (select count(*) from public.user_profiles) = 1
  and (select id from public.user_profiles) = :LEARN_A::uuid,
  'D.1 learner A sees exactly one profile: their own');

-- ===========================================================================
-- E. Learner A cannot read Learner B in the same school.
-- ===========================================================================
select pg_temp.assert(
  (select count(*) from public.user_profiles where id = :LEARN_B::uuid) = 0,
  'E.1 learner A cannot read learner B');

-- ===========================================================================
-- F. Learner cannot read teacher or administrator profiles.
-- ===========================================================================
select pg_temp.assert(
  (select count(*) from public.user_profiles
     where id in (:TEACH_A::uuid, :ADMIN_A::uuid, :PADMIN::uuid)) = 0,
  'F.1 learner A cannot read teacher/admin/platform profiles');

-- ===========================================================================
-- G. Teacher sees only their own profile until class assignments exist.
-- ===========================================================================
select pg_temp.as_user(:TEACH_A::uuid);
select pg_temp.assert(
  (select count(*) from public.user_profiles) = 1
  and (select id from public.user_profiles) = :TEACH_A::uuid,
  'G.1 teacher A sees only own profile');

-- ===========================================================================
-- H. School admin cannot grant platform_admin.
-- ===========================================================================
select pg_temp.as_user(:ADMIN_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e1e1'::uuid, 'platform_admin', null);
    raise exception 'ASSERT FAILED: H.1 school_admin granted platform_admin';
  exception when sqlstate '42501' then
    raise notice 'PASS: H.1 school_admin cannot grant platform_admin';
  end;
end $$;

-- ===========================================================================
-- I. School admin cannot grant school_admin.
-- ===========================================================================
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e1e1'::uuid, 'school_admin',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: I.1 school_admin granted school_admin';
  exception when sqlstate '42501' then
    raise notice 'PASS: I.1 school_admin cannot grant school_admin';
  end;
end $$;

-- ===========================================================================
-- J. Teacher cannot create role assignments.
-- ===========================================================================
select pg_temp.as_user(:TEACH_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e1e1'::uuid, 'learner',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: J.1 teacher created a role assignment';
  exception when sqlstate '42501' then
    raise notice 'PASS: J.1 teacher cannot create role assignments';
  end;
end $$;
-- Also: teacher cannot INSERT into the table directly.
do $$
begin
  begin
    insert into public.user_role_assignments
      (user_id, organization_id, role_key, school_id, is_active)
    values ('00000000-0000-0000-0000-00000000e1e1'::uuid,
            '00000000-0000-0000-0000-000000000011'::uuid, 'learner',
            '00000000-0000-0000-0000-00000000001a'::uuid, true);
    raise exception 'ASSERT FAILED: J.2 teacher direct INSERT succeeded';
  exception when insufficient_privilege or sqlstate '42501' then
    raise notice 'PASS: J.2 teacher direct table INSERT denied';
  end;
end $$;

-- ===========================================================================
-- K. Learner cannot create role assignments.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e2e2'::uuid, 'learner',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: K.1 learner created a role assignment';
  exception when sqlstate '42501' then
    raise notice 'PASS: K.1 learner cannot create role assignments';
  end;
end $$;

-- ===========================================================================
-- L. User cannot assign a role to themselves.
-- ===========================================================================
select pg_temp.as_user(:ADMIN_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000a1a1'::uuid, 'teacher',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: L.1 self role assignment succeeded';
  exception when sqlstate '42501' then
    raise notice 'PASS: L.1 user cannot self-assign a role';
  end;
end $$;

-- ===========================================================================
-- M. User cannot create their own membership.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
do $$
begin
  begin
    perform public.add_school_membership(
      '00000000-0000-0000-0000-00000000e1e1'::uuid,
      '00000000-0000-0000-0000-00000000001b'::uuid);
    raise exception 'ASSERT FAILED: M.1 self membership creation succeeded';
  exception when sqlstate '42501' then
    raise notice 'PASS: M.1 user cannot create own membership (RPC)';
  end;
end $$;
-- Direct table INSERT of own membership denied too.
do $$
begin
  begin
    insert into public.school_memberships
      (user_id, organization_id, school_id, is_active)
    values ('00000000-0000-0000-0000-00000000e1e1'::uuid,
            '00000000-0000-0000-0000-000000000011'::uuid,
            '00000000-0000-0000-0000-00000000001b'::uuid, true);
    raise exception 'ASSERT FAILED: M.2 direct self membership INSERT succeeded';
  exception when insufficient_privilege or sqlstate '42501' then
    raise notice 'PASS: M.2 direct membership INSERT denied';
  end;
end $$;

-- ===========================================================================
-- N. User cannot reactivate or update their own membership.
-- ===========================================================================
-- Inactive user tries to reactivate own membership via RPC.
select pg_temp.as_user(:INACT::uuid);
do $$
declare v_mid uuid;
begin
  -- Find own membership id via a definer read path is not available; use known.
  select id into v_mid from public.school_memberships
    where user_id = '00000000-0000-0000-0000-00000000b8b8'::uuid limit 1;
  begin
    perform public.set_membership_active(v_mid, true);
    raise exception 'ASSERT FAILED: N.1 self membership reactivation succeeded';
  exception when sqlstate '42501' then
    raise notice 'PASS: N.1 user cannot reactivate own membership (RPC)';
  end;
end $$;
-- Direct UPDATE of own membership denied.
do $$
begin
  begin
    update public.school_memberships set is_active = true
      where user_id = '00000000-0000-0000-0000-00000000b8b8'::uuid;
    if not found then
      raise notice 'PASS: N.2 direct membership UPDATE affected 0 rows (RLS)';
    else
      raise exception 'ASSERT FAILED: N.2 self membership UPDATE succeeded';
    end if;
  exception when insufficient_privilege then
    raise notice 'PASS: N.2 direct membership UPDATE denied (privilege)';
  end;
end $$;

-- ===========================================================================
-- O. Inactive membership provides no school access.
-- ===========================================================================
select pg_temp.as_user(:INACT::uuid);
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL2::uuid) = 0,
  'O.1 inactive member cannot read their (inactive) school');

-- ===========================================================================
-- P. Soft-deleted membership provides no school access.
-- ===========================================================================
select pg_temp.as_user(:DELD::uuid);
select pg_temp.assert(
  (select count(*) from public.schools where id = :SCHOOL2::uuid) = 0,
  'P.1 soft-deleted member cannot read their school');

-- ===========================================================================
-- Q. Mismatched school_id and organization_id fails (composite FK).
-- ===========================================================================
select pg_temp.reset_auth();
do $$
begin
  begin
    -- School 3 belongs to Org 2; pairing it with Org 1 must fail.
    insert into public.school_memberships
      (user_id, organization_id, school_id, is_active)
    values ('00000000-0000-0000-0000-00000000e1e1'::uuid,
            '00000000-0000-0000-0000-000000000011'::uuid,
            '00000000-0000-0000-0000-00000000002c'::uuid, true);
    raise exception 'ASSERT FAILED: Q.1 mismatched org/school inserted';
  exception when foreign_key_violation then
    raise notice 'PASS: Q.1 mismatched school/org rejected by composite FK';
  end;
end $$;

-- ===========================================================================
-- R. School Admin for School 1 cannot assign teacher/learner for School 2/3.
-- ===========================================================================
select pg_temp.as_user(:ADMIN_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e1e1'::uuid, 'teacher',
      '00000000-0000-0000-0000-00000000001b'::uuid);
    raise exception 'ASSERT FAILED: R.1 school_admin assigned into School 2';
  exception when sqlstate '42501' then
    raise notice 'PASS: R.1 school_admin cannot assign into a school they do not administer';
  end;
end $$;

-- ===========================================================================
-- S. School admin cannot assign a role to a user without active membership.
-- ===========================================================================
-- learner B has active membership in School 1; remove it to test, using owner.
select pg_temp.reset_auth();
update public.school_memberships set is_active = false
  where user_id = '00000000-0000-0000-0000-00000000e2e2'::uuid
    and school_id = '00000000-0000-0000-0000-00000000001a'::uuid;
select pg_temp.as_user(:ADMIN_A::uuid);
do $$
begin
  begin
    perform public.assign_role(
      '00000000-0000-0000-0000-00000000e2e2'::uuid, 'teacher',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: S.1 assigned role without active membership';
  exception when sqlstate '42501' then
    raise notice 'PASS: S.1 cannot assign role to user without active membership';
  end;
end $$;
-- restore learner B membership
select pg_temp.reset_auth();
update public.school_memberships set is_active = true
  where user_id = '00000000-0000-0000-0000-00000000e2e2'::uuid
    and school_id = '00000000-0000-0000-0000-00000000001a'::uuid;

-- ===========================================================================
-- T. Ordinary user cannot change organization_id.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
do $$
begin
  begin
    update public.user_profiles set organization_id = '00000000-0000-0000-0000-000000000022'::uuid
      where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
    raise exception 'ASSERT FAILED: T.1 changed organization_id';
  exception when insufficient_privilege then
    raise notice 'PASS: T.1 cannot change organization_id (column privilege)';
  end;
end $$;

-- ===========================================================================
-- U. Ordinary user cannot change email.
-- ===========================================================================
do $$
begin
  begin
    update public.user_profiles set email = 'hacked@example.com'
      where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
    raise exception 'ASSERT FAILED: U.1 changed email';
  exception when insufficient_privilege then
    raise notice 'PASS: U.1 cannot change email (column privilege)';
  end;
end $$;

-- ===========================================================================
-- V. Ordinary user cannot change is_active directly.
-- ===========================================================================
do $$
begin
  begin
    update public.user_profiles set is_active = false
      where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
    raise exception 'ASSERT FAILED: V.1 changed is_active directly';
  exception when insufficient_privilege then
    raise notice 'PASS: V.1 cannot change is_active directly (column privilege)';
  end;
end $$;

-- ===========================================================================
-- W. Ordinary user cannot change audit fields.
-- ===========================================================================
do $$
begin
  begin
    update public.user_profiles set created_by = '00000000-0000-0000-0000-00000000e1e1'::uuid
      where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
    raise exception 'ASSERT FAILED: W.1 changed created_by';
  exception when insufficient_privilege then
    raise notice 'PASS: W.1 cannot change audit fields (column privilege)';
  end;
end $$;

-- ===========================================================================
-- X. Ordinary user CAN update full_name and phone.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
update public.user_profiles set full_name = 'Learner A Updated', phone = '+254700000000'
  where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
select pg_temp.assert(
  (select full_name from public.user_profiles where id = :LEARN_A::uuid) = 'Learner A Updated'
  and (select phone from public.user_profiles where id = :LEARN_A::uuid) = '+254700000000',
  'X.1 ordinary user can update full_name and phone');

-- ===========================================================================
-- Y. Platform admin cannot directly UPDATE protected columns via table API.
-- ===========================================================================
select pg_temp.as_user(:PADMIN::uuid);
do $$
begin
  begin
    update public.user_profiles set email = 'padmin-hack@example.com'
      where id = '00000000-0000-0000-0000-00000000e1e1'::uuid;
    raise exception 'ASSERT FAILED: Y.1 platform_admin changed email via table API';
  exception when insufficient_privilege then
    raise notice 'PASS: Y.1 platform_admin cannot change protected column via table API';
  end;
end $$;

-- ===========================================================================
-- Z. Platform admin can soft-delete and restore another profile via RPCs.
-- ===========================================================================
select pg_temp.as_user(:PADMIN::uuid);
select public.soft_delete_user_profile(:LEARN_B::uuid);
select pg_temp.reset_auth();
select pg_temp.assert(
  (select deleted_at is not null from public.user_profiles where id = :LEARN_B::uuid),
  'Z.1 platform_admin soft-deleted learner B');
select pg_temp.as_user(:PADMIN::uuid);
select public.restore_user_profile(:LEARN_B::uuid);
select pg_temp.reset_auth();
select pg_temp.assert(
  (select deleted_at is null from public.user_profiles where id = :LEARN_B::uuid),
  'Z.2 platform_admin restored learner B');

-- ===========================================================================
-- AA. Platform admin cannot soft-delete themselves.
-- ===========================================================================
select pg_temp.as_user(:PADMIN::uuid);
do $$
begin
  begin
    perform public.soft_delete_user_profile('00000000-0000-0000-0000-00000000f0f0'::uuid);
    raise exception 'ASSERT FAILED: AA.1 platform_admin soft-deleted self';
  exception when sqlstate '42501' then
    raise notice 'PASS: AA.1 platform_admin cannot soft-delete self';
  end;
end $$;

-- ===========================================================================
-- AB. Authorized school_admin can use set_user_active_status in their school.
-- ===========================================================================
select pg_temp.as_user(:ADMIN_A::uuid);
select public.set_user_active_status(:LEARN_A::uuid, false);
select pg_temp.reset_auth();
select pg_temp.assert(
  (select is_active = false from public.user_profiles where id = :LEARN_A::uuid),
  'AB.1 school_admin set active status for user in their school');
-- restore
select pg_temp.as_user(:ADMIN_A::uuid);
select public.set_user_active_status(:LEARN_A::uuid, true);
select pg_temp.reset_auth();

-- AB negative: school_admin B (other org/school) cannot change learner A status.
select pg_temp.as_user(:ADMIN_B::uuid);
do $$
begin
  begin
    perform public.set_user_active_status('00000000-0000-0000-0000-00000000e1e1'::uuid, false);
    raise exception 'ASSERT FAILED: AB.2 unauthorized school_admin changed status';
  exception when sqlstate '42501' then
    raise notice 'PASS: AB.2 school_admin cannot change status outside their school';
  end;
end $$;

-- ===========================================================================
-- AC. Unauthorized callers cannot use protected RPC operations.
-- ===========================================================================
select pg_temp.as_user(:LEARN_A::uuid);
do $$
begin
  begin
    perform public.soft_delete_user_profile('00000000-0000-0000-0000-00000000e2e2'::uuid);
    raise exception 'ASSERT FAILED: AC.1 learner soft-deleted a profile';
  exception when sqlstate '42501' then
    raise notice 'PASS: AC.1 learner cannot soft-delete profiles';
  end;
  begin
    perform public.set_user_active_status('00000000-0000-0000-0000-00000000e2e2'::uuid, false);
    raise exception 'ASSERT FAILED: AC.2 learner changed active status';
  exception when sqlstate '42501' then
    raise notice 'PASS: AC.2 learner cannot change active status';
  end;
end $$;

-- ===========================================================================
-- AD. Anonymous access is denied.
--
-- anon holds NO table privileges and matches NO policy, so a read is denied
-- outright (permission denied) rather than returning filtered rows. Either
-- outcome (error, or zero rows) is an acceptable denial; we assert the strong
-- form actually produced: permission denied.
-- ===========================================================================
select pg_temp.as_anon();
do $$
begin
  begin
    perform count(*) from public.organizations;
    raise exception 'ASSERT FAILED: AD.1 anon read organizations';
  exception when insufficient_privilege then
    raise notice 'PASS: AD.1 anon cannot read organizations';
  end;
  begin
    perform count(*) from public.schools;
    raise exception 'ASSERT FAILED: AD.2 anon read schools';
  exception when insufficient_privilege then
    raise notice 'PASS: AD.2 anon cannot read schools';
  end;
  begin
    perform count(*) from public.user_profiles;
    raise exception 'ASSERT FAILED: AD.3 anon read user_profiles';
  exception when insufficient_privilege then
    raise notice 'PASS: AD.3 anon cannot read user_profiles';
  end;
  begin
    perform public.assign_role('00000000-0000-0000-0000-00000000e1e1'::uuid, 'learner',
      '00000000-0000-0000-0000-00000000001a'::uuid);
    raise exception 'ASSERT FAILED: AD.4 anon executed assign_role';
  exception when insufficient_privilege or sqlstate '28000' or sqlstate '42501' then
    raise notice 'PASS: AD.4 anon cannot execute protected RPC';
  end;
end $$;

-- ===========================================================================
-- AE. Platform admin can access all intended data.
-- ===========================================================================
select pg_temp.as_user(:PADMIN::uuid);
select pg_temp.assert(
  (select count(*) from public.organizations) = 2,
  'AE.1 platform_admin reads all organizations');
select pg_temp.assert(
  (select count(*) from public.schools) = 3,
  'AE.2 platform_admin reads all schools');
select pg_temp.assert(
  (select count(*) from public.user_profiles) = 9,
  'AE.3 platform_admin reads all profiles');
select pg_temp.assert(
  (select count(*) from public.user_role_assignments) >= 7,
  'AE.4 platform_admin reads all role assignments');

select pg_temp.reset_auth();

-- ===========================================================================
-- AF. No RPC contains DISABLE TRIGGER or ENABLE TRIGGER.
-- ===========================================================================
select pg_temp.assert(
  (select count(*) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and (p.prosrc ilike '%disable trigger%' or p.prosrc ilike '%enable trigger%')
  ) = 0,
  'AF.1 no public function contains DISABLE/ENABLE TRIGGER');

-- ===========================================================================
-- AG. No custom session/GUC flag is used as an authorization bypass.
-- ===========================================================================
-- Our authorization functions read only auth.uid()/auth.role() (JWT-backed) and
-- real table rows. Assert none of our security functions reference a custom
-- current_setting()/set_config() authorization flag (request.jwt.* is the
-- platform-standard identity channel, not a custom bypass).
select pg_temp.assert(
  (select count(*) from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public','private')
     and p.prosrc ~* 'current_setting|set_config'
     and p.prosrc !~* 'request\.jwt'
  ) = 0,
  'AG.1 no security function relies on a custom GUC flag for authorization');

select 'ALL ADVERSARIAL TESTS PASSED (A–AG)' as result;

rollback;
