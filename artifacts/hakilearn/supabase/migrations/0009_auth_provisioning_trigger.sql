-- Auth provisioning trigger
-- When a new auth.users record is created, automatically create a user_profiles record.
-- organization_id is read from raw_user_meta_data supplied at invite time.
-- If organization_id is missing or invalid, the insert is rejected.

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public, pg_catalog
AS $$
DECLARE
  v_organization_id uuid;
BEGIN
  v_organization_id := (NEW.raw_user_meta_data->>'organization_id')::uuid;

  IF v_organization_id IS NULL THEN
    RAISE EXCEPTION 'organization_id is required in user metadata';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organizations WHERE id = v_organization_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'organization % does not exist or is inactive', v_organization_id;
  END IF;

  INSERT INTO public.user_profiles (
    id,
    organization_id,
    full_name,
    email,
    is_active,
    created_by,
    updated_by
  ) VALUES (
    NEW.id,
    v_organization_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    true,
    NEW.id,
    NEW.id
  );

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM authenticated;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();
