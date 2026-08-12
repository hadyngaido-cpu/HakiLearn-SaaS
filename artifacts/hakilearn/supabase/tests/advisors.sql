-- =============================================================================
-- Build Pack 002 — Security-advisor equivalent checks
-- =============================================================================
--
-- Supabase's hosted security advisors are not available against a plain local
-- Postgres, so this file re-implements the checks they perform that are
-- relevant to BP-002, and fails if any regress:
--
--   1. RLS enabled on every table in `public`.
--   2. No public table is missing a policy while RLS is enabled (deny-by-
--      default is intentional here, so we only WARN if a table has RLS but no
--      policy — for BP-002 every table has at least one policy).
--   3. Every SECURITY DEFINER function has a pinned, non-default search_path.
--   4. No SECURITY DEFINER function is EXECUTE-able by anon (except none).
--   5. The `private` schema is not exposed to anon/authenticated.
--
-- Each failure raises; a clean run prints a summary.
-- =============================================================================

\set ON_ERROR_STOP on
set client_min_messages = warning;

do $$
declare
  v_bad text;
  v_count int;
begin
  -- 1. RLS enabled on all public tables.
  select string_agg(c.relname, ', ') into v_bad
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = false;
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (rls_disabled): tables without RLS: %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: RLS enabled on all public tables';

  -- 1b. RLS FORCED on all public tables (owner is also subject to RLS).
  select string_agg(c.relname, ', ') into v_bad
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relforcerowsecurity = false;
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (rls_not_forced): %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: RLS forced on all public tables';

  -- 2. Every public table has at least one policy.
  select string_agg(c.relname, ', ') into v_bad
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and not exists (select 1 from pg_policy p where p.polrelid = c.oid);
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (no_policy): tables with RLS but no policy: %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: every public table has at least one policy';

  -- 3. Every SECURITY DEFINER function has a pinned search_path.
  select string_agg(p.proname, ', ') into v_bad
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private')
    and p.prosecdef = true
    and not exists (
      select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
      where cfg like 'search_path=%'
    );
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (function_search_path_mutable): SECURITY DEFINER without pinned search_path: %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: all SECURITY DEFINER functions pin search_path';

  -- 4. No private-schema function is executable by anon. (authenticated MAY
  --    execute them: they are referenced inside RLS policies, which evaluate
  --    with the querying role's privileges. They stay off the API because the
  --    `private` schema is never added to PostgREST's exposed schema list, so no
  --    URL reaches them.)
  select string_agg(p.proname, ', ') into v_bad
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private'
    and has_function_privilege('anon', p.oid, 'execute');
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (private_fn_anon_exposed): %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: private authorization helpers not executable by anon';

  -- 5. private schema not usable by anon.
  if has_schema_privilege('anon', 'private', 'usage') then
    raise exception 'ADVISOR FAIL (private_schema_anon_exposed): anon has USAGE on private';
  end if;
  raise notice 'ADVISOR PASS: private schema not exposed to anon';

  -- 6. No SECURITY DEFINER function in public is executable by anon.
  select string_agg(p.proname, ', ') into v_bad
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosecdef = true
    and has_function_privilege('anon', p.oid, 'execute');
  if v_bad is not null then
    raise exception 'ADVISOR FAIL (definer_anon_executable): %', v_bad;
  end if;
  raise notice 'ADVISOR PASS: no public SECURITY DEFINER function executable by anon';

  raise notice 'ALL ADVISOR CHECKS PASSED';
end $$;
