# HakiLearn — Database Schema (Build Pack 002)

Multi-tenant PostgreSQL foundation for HakiLearn on Supabase. This document is
the source of truth for the schema created by `supabase/migrations`. It
establishes the **authorization model before authentication is introduced**
(auth wiring is a later Build Pack).

> Scope note: BP-002 creates only the tenancy/identity foundation — six tables,
> the closed role reference table, controlled RPCs, RLS, and helper functions.
> No educational-domain entities (classes, subjects, grades, mastery, etc.).

---

## A. Entity–Relationship overview

```
auth.users (Supabase Auth — identity source of truth)
   │ 1:1 (shared PK)
   ▼
user_profiles ──────────────┐
   │ organization_id         │ (id, organization_id) composite target
   ▼                         │
organizations               │
   │ id (composite target)   │
   ▼                         │
schools (id, organization_id)│
   ▲            ▲            │
   │            │            │
   │   school_memberships ───┘  (user_id, organization_id) → user_profiles
   │      (school_id, organization_id) → schools
   │
   └── user_role_assignments
          (school_id, organization_id) → schools
          (user_id,   organization_id) → user_profiles
          role_key → roles

roles (closed reference: platform_admin | school_admin | teacher | learner)
```

Tenancy keys are **`organization_id`** and **`school_id`**. There is **no
`tenant_id`**. Organization/school consistency is enforced with **composite
foreign keys**, so a mismatched `(school_id, organization_id)` pair fails at
write time and is never silently corrected.

---

## B. Tables and columns

### organizations

Top-level tenant.

| column                  | type              | notes                                     |
| ----------------------- | ----------------- | ----------------------------------------- |
| id                      | uuid PK           | `gen_random_uuid()`                       |
| name                    | text              | not blank                                 |
| slug                    | text              | lowercase kebab; unique among non-deleted |
| is_active               | boolean           | default true                              |
| created_at / updated_at | timestamptz       | trigger-managed                           |
| created_by / updated_by | uuid → auth.users | trigger-managed                           |
| deleted_at              | timestamptz       | soft delete                               |

### schools

Belongs to exactly one organization. **School authority is scoped here, never
inferred from organization membership.**

| column             | type                 | notes                            |
| ------------------ | -------------------- | -------------------------------- |
| id                 | uuid PK              |                                  |
| organization_id    | uuid → organizations | not null                         |
| name               | text                 | not blank                        |
| slug               | text                 | unique per org among non-deleted |
| is_active          | boolean              | default true                     |
| audit + deleted_at |                      | as above                         |

Composite unique `(id, organization_id)` is the target for child composite FKs.

### user_profiles

**1:1 with `auth.users`** (shared primary key). `email` is **system-managed**
and mirrors `auth.users`.

| column             | type                     | notes                          |
| ------------------ | ------------------------ | ------------------------------ |
| id                 | uuid PK → auth.users(id) | ON DELETE CASCADE              |
| organization_id    | uuid → organizations     | not null                       |
| full_name          | text                     | **user-editable**              |
| email              | text                     | system-managed; format-checked |
| phone              | text                     | **user-editable**              |
| is_active          | boolean                  | changed only via RPC           |
| audit + deleted_at |                          | trigger/RPC-managed            |

Composite unique `(id, organization_id)`.

### roles

Closed reference table. Exactly four rows, fixed by migration. `is_platform_scoped`
distinguishes `platform_admin` from the school-scoped roles.

### user_role_assignments

Binds a user to a role, optionally scoped to a school.

| column             | type                 | notes                        |
| ------------------ | -------------------- | ---------------------------- |
| id                 | uuid PK              |                              |
| user_id            | uuid → auth.users    |                              |
| organization_id    | uuid → organizations |                              |
| role_key           | text → roles(key)    |                              |
| school_id          | uuid                 | NULL only for platform_admin |
| is_active          | boolean              |                              |
| audit + deleted_at |                      |                              |

### school_memberships

User↔school membership. **Only active, non-deleted rows grant access.**

| column             | type                 | notes                    |
| ------------------ | -------------------- | ------------------------ |
| id                 | uuid PK              |                          |
| user_id            | uuid → auth.users    |                          |
| organization_id    | uuid → organizations |                          |
| school_id          | uuid                 |                          |
| is_active          | boolean              | inactive ⇒ no access     |
| audit + deleted_at |                      | soft-deleted ⇒ no access |

---

## C. Constraints and indexes

- **Composite FKs (org/school consistency):**
  - `schools(id, organization_id)` unique → child target
  - `school_memberships(school_id, organization_id) → schools(id, organization_id)`
  - `user_role_assignments(school_id, organization_id) → schools(id, organization_id)`
  - `*_user_org_fk (user_id, organization_id) → user_profiles(id, organization_id)`
- **Scope discipline check** on `user_role_assignments`:
  `platform_admin ⇒ school_id NULL`; every other role ⇒ `school_id NOT NULL`.
- **Filtered unique indexes:**
  - org slug unique where `deleted_at is null`
  - school slug unique per org where `deleted_at is null`
  - one active role assignment per `(user, role, school)` where active & not deleted
  - one active membership per `(user, school)` where active & not deleted
- **Format checks:** slug kebab-case; email shape on `user_profiles.email`.
- **Supporting indexes** on every foreign-key/tenancy column (filtered to
  non-deleted rows) for policy performance.

---

## D. Role-scope model

| role           | scope    | school_id | assignable by                                  |
| -------------- | -------- | --------- | ---------------------------------------------- |
| platform_admin | platform | NULL      | platform_admin only                            |
| school_admin   | school   | required  | platform_admin only                            |
| teacher        | school   | required  | platform_admin, or school_admin of that school |
| learner        | school   | required  | platform_admin, or school_admin of that school |

School-level authority is **never** inferred from organization membership alone.

---

## E. Row Level Security

RLS is **enabled and forced** on all six tables. Default posture is **deny**;
anonymous callers match no policy and hold no table privileges.

- **platform_admin** — full access to all tables (via `is_platform_admin()`).
- **school_admin** — reads schools they actively administer and profiles of
  users with active membership there; assigns teacher/learner only within those
  schools (through RPCs); cannot assign school_admin/platform_admin.
- **teacher** — reads schools where they have active membership; reads only
  their own profile (least privilege until class assignments exist).
- **learner** — reads only their own profile.

Organization-wide read is **never** a substitute for school-level authorization.
Write authority for `user_role_assignments` and `school_memberships` is not
granted to authenticated callers at the table level — all privileged mutation
flows through the controlled RPCs.

---

## F. Helper functions (`private` schema)

Referenced inside RLS policies; SECURITY DEFINER with pinned `search_path`.
Executable by `authenticated` (needed for policy evaluation) but unreachable via
PostgREST because the `private` schema is not exposed; `anon` gets nothing.

`is_platform_admin()`, `has_role(text)`, `has_role_in_org(text, uuid)`,
`has_role_in_school(text, uuid)`, `is_school_admin_for_school(uuid)`,
`get_user_organization_ids()`, `get_user_school_ids()`,
`get_admin_school_ids()`, `is_admin_for_users_school(uuid)`.

Access is read only from real, active, non-deleted assignment/membership rows —
never from client-supplied session/GUC flags.

---

## G. Controlled RPCs (`public` schema) and privileges

All SECURITY DEFINER, pinned `search_path`, validate `auth.uid()` and caller
authorization internally, and never `DISABLE/ENABLE TRIGGER`. `EXECUTE` granted
to `authenticated` only; revoked from `anon`/`PUBLIC`.

| function                                           | purpose                  | authority                                                                                                                             |
| -------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `assign_role(target, p_role_key, p_school_id)`     | create assignment        | no self-assign; platform_admin any role; school_admin only teacher/learner in schools they administer; target needs active membership |
| `revoke_role(assignment_id)`                       | soft-revoke              | no self-revoke; school_admin limited to teacher/learner in their schools                                                              |
| `add_school_membership(target, p_school_id)`       | create membership        | no self-membership; platform_admin or school_admin of the school                                                                      |
| `set_membership_active(membership_id, new_status)` | toggle membership        | no self-modify; platform_admin or school_admin of the school                                                                          |
| `set_user_active_status(target, new_status)`       | toggle profile is_active | platform_admin any; school_admin only users active in their schools; no self-change for non-platform admins                           |
| `soft_delete_user_profile(target)`                 | soft delete profile      | platform_admin only; not self                                                                                                         |
| `restore_user_profile(target)`                     | restore profile          | platform_admin only                                                                                                                   |

---

## H. Column-level privileges

`authenticated` receives:

- `roles`: SELECT only.
- `organizations` / `schools`: SELECT; INSERT/UPDATE on business columns only
  (RLS restricts rows to platform_admin). Audit columns never grantable.
- `user_profiles`: SELECT; **UPDATE only on `full_name` and `phone`**. Every
  protected column (`id`, `organization_id`, `email`, `is_active`, audit fields,
  `deleted_at`) is ungranted, so direct UPDATE is rejected — even for
  platform_admin via the table API.
- `user_role_assignments` / `school_memberships`: SELECT only. All mutation via
  RPCs.

`anon` receives no privileges on any application table.

---

## I. Email rules

`user_profiles.email` is system-managed and mirrors `auth.users`. It is not
user- or admin-editable through the table API (no column UPDATE grant). No
helper exposes arbitrary `auth.users` email lookups; any future internal helper
must be SECURITY DEFINER, pin `search_path`, and revoke EXECUTE from
`PUBLIC`/`anon`/`authenticated`.

---

## J. Audit and soft-delete rules

The `private.set_audit_fields()` BEFORE trigger sets `created_*`/`updated_*` from
`now()` and `auth.uid()` on INSERT and refreshes `updated_*` on UPDATE, ignoring
any client-supplied values. `deleted_at` is not directly writable by
authenticated users; profile soft-delete/restore go through the dedicated RPCs.

---

## K. Testing and advisors

- `supabase/tests/run-db-tests.sh` builds a scratch database from the exact
  migrations plus a **test-only** Supabase compatibility shim, loads adversarial
  fixtures (test-only, separate from production migrations), and runs:
  - `adversarial.sql` — cases **A–AG** across multiple identities.
  - `advisors.sql` — security-advisor-equivalent checks (RLS enabled+forced,
    every table has a policy, SECURITY DEFINER functions pin search_path, no
    private helper or public definer function executable by `anon`, `private`
    schema not exposed to `anon`).

Run: `pnpm --filter @workspace/hakilearn run test:db`.
