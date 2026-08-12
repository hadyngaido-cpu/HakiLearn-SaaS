---
name: HakiLearn Supabase DB testing on plain Postgres
description: How BP-002 Supabase migrations are tested against Replit's plain local Postgres, and the non-obvious RLS/privilege constraints that must hold.
---

# Testing Supabase migrations without Supabase

Replit's local Postgres (`DATABASE_URL`) is plain PostgreSQL 16 — no `auth`
schema, no `auth.uid()`, no `anon`/`authenticated`/`service_role` roles. To run
the real Supabase migration SQL unmodified, a **test-only** compatibility shim
recreates those (`supabase/tests/harness/00_supabase_shim.sql`): the `auth`
schema + `auth.users`, `auth.uid()`/`auth.role()` reading `request.jwt.claim.*`
GUCs, and the API roles. The runner builds a throwaway database, applies the
shim + every migration in order, seeds fixtures, and runs the suite, then drops
the DB. Fixtures are deliberately separate from production migrations.

**Why:** the production migrations must stay Supabase-faithful; the shim keeps
platform assumptions out of the migrations while still allowing local testing.

**How to apply:** `pnpm --filter @workspace/hakilearn run test:db`. Switch
identity in tests with `SET request.jwt.claim.sub` + `SET ROLE authenticated`.

## Non-obvious constraints that MUST hold

- **RLS-helper functions must be EXECUTE-able by `authenticated`.** Policies are
  evaluated with the querying role's privileges, so a policy that calls
  `private.foo()` fails with "permission denied for function foo" unless
  `authenticated` has EXECUTE. They stay off the API by living in the `private`
  schema (never added to PostgREST's exposed schema list) — NOT by revoking
  EXECUTE. `anon` gets nothing.
- **UUID fixtures must be valid hex.** Suffixes like `...p0`/`...t1` fail
  (`p`,`t` aren't hex). Use hex-only tags (`f0`, `c1`, `e1`, ...).
- **RPC parameters must not shadow column names.** A param named `school_id`
  makes `sm.school_id = school_id` ambiguous inside the function. Prefix params
  (`p_school_id`, `p_role_key`).
- **anon denial is "permission denied", not "0 rows".** With no table grants,
  anon reads raise `insufficient_privilege` rather than returning an empty set —
  assert the exception, not a zero count.
- **Trigger functions:** revoking EXECUTE from PUBLIC/anon/authenticated does
  NOT stop the trigger from firing (Postgres skips the EXECUTE check for trigger
  invocation), and the local advisor check flags any `private` function
  anon can execute — so revoke it.
