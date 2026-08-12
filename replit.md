# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- HakiLearn app: `artifacts/hakilearn` (Next.js 15 / React 19).
- Database schema source of truth: `artifacts/hakilearn/supabase/migrations/` (numbered SQL). Human docs: `artifacts/hakilearn/supabase/SCHEMA.md`.
- Generated DB TypeScript types: `artifacts/hakilearn/lib/database/types.ts` (kept in lockstep with migrations).
- DB tests + security-advisor checks: `artifacts/hakilearn/supabase/tests/` (`pnpm --filter @workspace/hakilearn run test:db`).

## Architecture decisions

- HakiLearn multi-tenancy uses `organization_id` + `school_id` (no `tenant_id`); org/school consistency is enforced by composite foreign keys, not app code.
- School-level authority is never inferred from organization membership — only active, non-deleted `school_memberships` / `user_role_assignments` grant access.
- All privileged mutation (role assignment, membership, active-status, soft-delete/restore) goes through SECURITY DEFINER RPCs in `public`; RLS helper functions live in the non-exposed `private` schema.
- Protected columns (email, is_active, org, audit, deleted_at) are locked via column-level privileges; ordinary users may only UPDATE `full_name` and `phone`.
- Supabase migrations are tested on Replit's plain Postgres via a test-only `auth`/roles shim (see `supabase/tests/harness/`); fixtures are separate from production migrations.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
