-- Extend handle_new_user to read role and school_id from invite metadata
-- and automatically create user_role_assignments and school_memberships
-- on user provisioning.

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public, pg_catalog
AS $$
DECLARE
  v_organization_id uuid;
  v_role_key        text;
  v_school_id       uuid;
  v_role_id         uuid;
BEGIN
  v_organization_id := (NEW.raw_user_meta_data->>'organization_id')::uuid;
  v_role_key        := NEW.raw_user_meta_data->>'role';
  v_school_id       := (NEW.raw_user_meta_data->>'school_id')::uuid;

  IF v_organization_id IS NULL THEN
    RAISE EXCEPTION 'organization_id is required in user metadata';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizations
    WHERE id = v_organization_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'organization % does not exist or is inactive', v_organization_id;
  END IF;

  INSERT INTO public.user_profiles (
    id, organization_id, full_name, email, is_active, created_by, updated_by
  ) VALUES (
    NEW.id,
    v_organization_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    true,
    NEW.id,
    NEW.id
  );

  IF v_role_key IS NOT NULL THEN
    SELECT id INTO v_role_id
    FROM public.roles
    WHERE key = v_role_key;

    IF v_role_id IS NULL THEN
      RAISE EXCEPTION 'invalid role: %', v_role_key;
    END IF;

    IF v_role_key IN ('teacher', 'learner', 'school_admin') AND v_school_id IS NULL THEN
      RAISE EXCEPTION 'school_id is required for role %', v_role_key;
    END IF;

    IF v_role_key = 'platform_admin' AND v_school_id IS NOT NULL THEN
      RAISE EXCEPTION 'platform_admin must not have a school_id';
    END IF;

    INSERT INTO public.user_role_assignments (
      user_id, organization_id, role_id, school_id, is_active, created_by, updated_by
    ) VALUES (
      NEW.id, v_organization_id, v_role_id, v_school_id, true, NEW.id, NEW.id
    );

    IF v_school_id IS NOT NULL THEN
      INSERT INTO public.school_memberships (
        user_id, organization_id, school_id, is_active, created_by, updated_by
      ) VALUES (
        NEW.id, v_organization_id, v_school_id, true, NEW.id, NEW.id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
