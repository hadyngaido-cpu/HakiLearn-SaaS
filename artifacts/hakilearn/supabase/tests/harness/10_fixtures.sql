-- =============================================================================
-- TEST HARNESS ONLY — Adversarial test fixtures (NOT production seed data)
-- =============================================================================
--
-- Deterministic identities and tenants for the adversarial suite. This is a
-- development test fixture and is deliberately separate from production
-- migrations. Fixed UUIDs make the assertions readable.
--
-- Inserts here run as the table owner (superuser in the harness), which
-- bypasses RLS/column privileges — exactly what a trusted provisioning path
-- (or platform_admin bootstrap) would do. The adversarial assertions then run
-- AS anon / authenticated with jwt.sub set, which is where RLS is exercised.
--
-- Layout:
--   Org 1 (11..): School 1 (1a..), School 2 (1b..)
--   Org 2 (22..): School 3 (2c..)
--
--   platform_admin (p0..)                  — platform-scoped
--   school_admin A (a1..)  -> School 1     (Org 1)
--   school_admin B (a2..)  -> School 3     (Org 2)
--   teacher A      (t1..)  -> School 1     (Org 1), active membership
--   teacher B      (t2..)  -> School 3     (Org 2), active membership
--   learner A      (l1..)  -> School 1     (Org 1), active membership
--   learner B      (l2..)  -> School 1     (Org 1), active membership
--   inactive user  (i1..)  -> School 2     (Org 1), INACTIVE membership
--   deleted user   (d1..)  -> School 2     (Org 1), SOFT-DELETED membership
-- =============================================================================

-- Disable audit triggers' dependence on auth.uid() by running as a seeded
-- platform admin context is unnecessary here: the harness owner bypasses the
-- column grants, and the trigger simply records NULL created_by for seed rows.

-- --- auth.users -------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f0f0'::uuid, 'platform.admin@example.com'),
  ('00000000-0000-0000-0000-00000000a1a1'::uuid, 'admin.school1@org1.example.com'),
  ('00000000-0000-0000-0000-00000000a2a2'::uuid, 'admin.school3@org2.example.com'),
  ('00000000-0000-0000-0000-00000000c1c1'::uuid, 'teacher.a@org1.example.com'),
  ('00000000-0000-0000-0000-00000000c2c2'::uuid, 'teacher.b@org2.example.com'),
  ('00000000-0000-0000-0000-00000000e1e1'::uuid, 'learner.a@org1.example.com'),
  ('00000000-0000-0000-0000-00000000e2e2'::uuid, 'learner.b@org1.example.com'),
  ('00000000-0000-0000-0000-00000000b8b8'::uuid, 'inactive.member@org1.example.com'),
  ('00000000-0000-0000-0000-00000000d9d9'::uuid, 'deleted.member@org1.example.com');

-- --- organizations ----------------------------------------------------------
insert into public.organizations (id, name, slug, is_active) values
  ('00000000-0000-0000-0000-000000000011'::uuid, 'Organization One', 'org-one', true),
  ('00000000-0000-0000-0000-000000000022'::uuid, 'Organization Two', 'org-two', true);

-- --- schools ----------------------------------------------------------------
insert into public.schools (id, organization_id, name, slug, is_active) values
  ('00000000-0000-0000-0000-00000000001a'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'School One',   'school-one',   true),
  ('00000000-0000-0000-0000-00000000001b'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'School Two',   'school-two',   true),
  ('00000000-0000-0000-0000-00000000002c'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, 'School Three', 'school-three', true);

-- --- user_profiles (1:1 with auth.users) ------------------------------------
insert into public.user_profiles (id, organization_id, full_name, email, phone, is_active) values
  ('00000000-0000-0000-0000-00000000f0f0'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Platform Admin', 'platform.admin@example.com', null, true),
  ('00000000-0000-0000-0000-00000000a1a1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Admin School1',  'admin.school1@org1.example.com', null, true),
  ('00000000-0000-0000-0000-00000000a2a2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, 'Admin School3',  'admin.school3@org2.example.com', null, true),
  ('00000000-0000-0000-0000-00000000c1c1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Teacher A',      'teacher.a@org1.example.com', null, true),
  ('00000000-0000-0000-0000-00000000c2c2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, 'Teacher B',      'teacher.b@org2.example.com', null, true),
  ('00000000-0000-0000-0000-00000000e1e1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Learner A',      'learner.a@org1.example.com', null, true),
  ('00000000-0000-0000-0000-00000000e2e2'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Learner B',      'learner.b@org1.example.com', null, true),
  ('00000000-0000-0000-0000-00000000b8b8'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Inactive User',  'inactive.member@org1.example.com', null, true),
  ('00000000-0000-0000-0000-00000000d9d9'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'Deleted User',   'deleted.member@org1.example.com', null, true);

-- --- school_memberships -----------------------------------------------------
-- Active memberships
insert into public.school_memberships (user_id, organization_id, school_id, is_active) values
  ('00000000-0000-0000-0000-00000000a1a1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000a2a2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, '00000000-0000-0000-0000-00000000002c'::uuid, true),
  ('00000000-0000-0000-0000-00000000c1c1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000c2c2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, '00000000-0000-0000-0000-00000000002c'::uuid, true),
  ('00000000-0000-0000-0000-00000000e1e1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000e2e2'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001a'::uuid, true);

-- Inactive membership (School 2, Org 1) — grants NO access.
insert into public.school_memberships (user_id, organization_id, school_id, is_active) values
  ('00000000-0000-0000-0000-00000000b8b8'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001b'::uuid, false);

-- Soft-deleted membership (School 2, Org 1) — grants NO access.
insert into public.school_memberships (user_id, organization_id, school_id, is_active, deleted_at) values
  ('00000000-0000-0000-0000-00000000d9d9'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-00000000001b'::uuid, true, now());

-- --- user_role_assignments --------------------------------------------------
insert into public.user_role_assignments (user_id, organization_id, role_key, school_id, is_active) values
  ('00000000-0000-0000-0000-00000000f0f0'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'platform_admin', null, true),
  ('00000000-0000-0000-0000-00000000a1a1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'school_admin', '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000a2a2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, 'school_admin', '00000000-0000-0000-0000-00000000002c'::uuid, true),
  ('00000000-0000-0000-0000-00000000c1c1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'teacher', '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000c2c2'::uuid, '00000000-0000-0000-0000-000000000022'::uuid, 'teacher', '00000000-0000-0000-0000-00000000002c'::uuid, true),
  ('00000000-0000-0000-0000-00000000e1e1'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'learner', '00000000-0000-0000-0000-00000000001a'::uuid, true),
  ('00000000-0000-0000-0000-00000000e2e2'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 'learner', '00000000-0000-0000-0000-00000000001a'::uuid, true);
