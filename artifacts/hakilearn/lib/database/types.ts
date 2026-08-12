/**
 * Generated TypeScript database types — Build Pack 002.
 *
 * Hand-authored to match the SQL migrations in supabase/migrations exactly.
 * This is the Supabase-style `Database` type: `Row` (select), `Insert`, and
 * `Update` variants per table, plus the RPC function signatures. Import the
 * `Database` type into the Supabase client for end-to-end type safety:
 *
 *   import type { Database } from '@/lib/database/types'
 *   createClient<Database>(url, key)
 *
 * SCOPE: BP-002 foundation only — the six tenancy/identity tables, the closed
 * role reference table, and the controlled RPCs. No educational-domain fields.
 *
 * Keep this file in lockstep with the migrations. If the schema changes, this
 * file must change in the same commit.
 */

// ─── Scalar aliases ───────────────────────────────────────────────────────────
export type Uuid = string
/** ISO-8601 timestamp with time zone. */
export type Timestamptz = string

/** The closed set of approved roles. Mirrors the roles table check constraint. */
export type RoleKey = 'platform_admin' | 'school_admin' | 'teacher' | 'learner'

// ─── Table row shapes ─────────────────────────────────────────────────────────

export interface OrganizationRow {
  id: Uuid
  name: string
  slug: string
  is_active: boolean
  created_at: Timestamptz
  updated_at: Timestamptz
  created_by: Uuid | null
  updated_by: Uuid | null
  deleted_at: Timestamptz | null
}

export interface SchoolRow {
  id: Uuid
  organization_id: Uuid
  name: string
  slug: string
  is_active: boolean
  created_at: Timestamptz
  updated_at: Timestamptz
  created_by: Uuid | null
  updated_by: Uuid | null
  deleted_at: Timestamptz | null
}

export interface UserProfileRow {
  id: Uuid
  organization_id: Uuid
  full_name: string | null
  /** System-managed. Mirrors auth.users; never client-editable. */
  email: string
  phone: string | null
  is_active: boolean
  created_at: Timestamptz
  updated_at: Timestamptz
  created_by: Uuid | null
  updated_by: Uuid | null
  deleted_at: Timestamptz | null
}

export interface RoleRow {
  key: RoleKey
  description: string
  is_platform_scoped: boolean
}

export interface UserRoleAssignmentRow {
  id: Uuid
  user_id: Uuid
  organization_id: Uuid
  role_key: RoleKey
  /** NULL only for platform_admin; required for all other roles. */
  school_id: Uuid | null
  is_active: boolean
  created_at: Timestamptz
  updated_at: Timestamptz
  created_by: Uuid | null
  updated_by: Uuid | null
  deleted_at: Timestamptz | null
}

export interface SchoolMembershipRow {
  id: Uuid
  user_id: Uuid
  organization_id: Uuid
  school_id: Uuid
  is_active: boolean
  created_at: Timestamptz
  updated_at: Timestamptz
  created_by: Uuid | null
  updated_by: Uuid | null
  deleted_at: Timestamptz | null
}

// ─── Insert / Update variants ─────────────────────────────────────────────────
//
// Columns managed by triggers or with database defaults are optional on Insert.
// Audit columns and protected columns are intentionally omitted from Insert /
// Update variants that authenticated callers use — the database rejects them.
// These types describe the *logical* writable surface; RLS and column
// privileges are the real enforcement.

export interface OrganizationInsert {
  id?: Uuid
  name: string
  slug: string
  is_active?: boolean
}

export interface OrganizationUpdate {
  name?: string
  slug?: string
  is_active?: boolean
  deleted_at?: Timestamptz | null
}

export interface SchoolInsert {
  id?: Uuid
  organization_id: Uuid
  name: string
  slug: string
  is_active?: boolean
}

export interface SchoolUpdate {
  name?: string
  slug?: string
  is_active?: boolean
  deleted_at?: Timestamptz | null
}

/**
 * The ONLY columns an ordinary authenticated user may update on their own
 * profile. Enforced by column-level privileges in migration 0006.
 */
export interface UserProfileUpdate {
  full_name?: string | null
  phone?: string | null
}

export interface UserRoleAssignmentRow_SelectOnly extends UserRoleAssignmentRow {
  /** Marker: authenticated callers cannot insert/update this table directly;
   *  use the assign_role / revoke_role RPCs. */
  readonly __selectOnly?: true
}

export interface SchoolMembershipRow_SelectOnly extends SchoolMembershipRow {
  /** Marker: authenticated callers cannot insert/update this table directly;
   *  use the add_school_membership / set_membership_active RPCs. */
  readonly __selectOnly?: true
}

// ─── RPC signatures ───────────────────────────────────────────────────────────

export interface DatabaseFunctions {
  assign_role: {
    Args: { target_user_id: Uuid; p_role_key: RoleKey; p_school_id?: Uuid | null }
    Returns: Uuid
  }
  revoke_role: {
    Args: { assignment_id: Uuid }
    Returns: undefined
  }
  add_school_membership: {
    Args: { target_user_id: Uuid; p_school_id: Uuid }
    Returns: Uuid
  }
  set_membership_active: {
    Args: { membership_id: Uuid; new_status: boolean }
    Returns: undefined
  }
  set_user_active_status: {
    Args: { target_user_id: Uuid; new_status: boolean }
    Returns: undefined
  }
  soft_delete_user_profile: {
    Args: { target_user_id: Uuid }
    Returns: undefined
  }
  restore_user_profile: {
    Args: { target_user_id: Uuid }
    Returns: undefined
  }
}

// ─── Supabase-style Database type ─────────────────────────────────────────────

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: OrganizationRow
        Insert: OrganizationInsert
        Update: OrganizationUpdate
      }
      schools: {
        Row: SchoolRow
        Insert: SchoolInsert
        Update: SchoolUpdate
      }
      user_profiles: {
        Row: UserProfileRow
        // No authenticated Insert path (provisioning is controlled).
        Insert: never
        Update: UserProfileUpdate
      }
      roles: {
        Row: RoleRow
        Insert: never
        Update: never
      }
      user_role_assignments: {
        Row: UserRoleAssignmentRow
        Insert: never
        Update: never
      }
      school_memberships: {
        Row: SchoolMembershipRow
        Insert: never
        Update: never
      }
    }
    Functions: DatabaseFunctions
    Enums: {
      role_key: RoleKey
    }
  }
}
