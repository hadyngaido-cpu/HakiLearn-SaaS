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

export type OrganizationRow = {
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

export type SchoolRow = {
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

export type UserProfileRow = {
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

export type RoleRow = {
  key: RoleKey
  description: string
  is_platform_scoped: boolean
}

export type UserRoleAssignmentRow = {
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

export type SchoolMembershipRow = {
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

export type OrganizationInsert = {
  id?: Uuid
  name: string
  slug: string
  is_active?: boolean
}

export type OrganizationUpdate = {
  name?: string
  slug?: string
  is_active?: boolean
  deleted_at?: Timestamptz | null
}

export type SchoolInsert = {
  id?: Uuid
  organization_id: Uuid
  name: string
  slug: string
  is_active?: boolean
}

export type SchoolUpdate = {
  name?: string
  slug?: string
  is_active?: boolean
  deleted_at?: Timestamptz | null
}

/**
 * The ONLY columns an ordinary authenticated user may update on their own
 * profile. Enforced by column-level privileges in migration 0006.
 */
export type UserProfileUpdate = {
  full_name?: string | null
  phone?: string | null
}

export type UserRoleAssignmentRow_SelectOnly = UserRoleAssignmentRow & {
  /** Marker: authenticated callers cannot insert/update this table directly;
   *  use the assign_role / revoke_role RPCs. */
  readonly __selectOnly?: true
}

export type SchoolMembershipRow_SelectOnly = SchoolMembershipRow & {
  /** Marker: authenticated callers cannot insert/update this table directly;
   *  use the add_school_membership / set_membership_active RPCs. */
  readonly __selectOnly?: true
}

// ─── RPC signatures ───────────────────────────────────────────────────────────

export type DatabaseFunctions = {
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
//
// Shape conforms to supabase-js v2.112+ GenericSchema: every table declares
// its `Relationships` (foreign keys, used to type embedded selects like
// `organizations(name)`), and the schema declares `Views`.

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: OrganizationRow
        Insert: OrganizationInsert
        Update: OrganizationUpdate
        Relationships: []
      }
      schools: {
        Row: SchoolRow
        Insert: SchoolInsert
        Update: SchoolUpdate
        Relationships: [
          {
            foreignKeyName: 'schools_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      user_profiles: {
        Row: UserProfileRow
        // No authenticated Insert path (provisioning is controlled).
        Insert: never
        Update: UserProfileUpdate
        Relationships: [
          {
            foreignKeyName: 'user_profiles_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
        ]
      }
      roles: {
        Row: RoleRow
        Insert: never
        Update: never
        Relationships: []
      }
      user_role_assignments: {
        Row: UserRoleAssignmentRow
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'user_role_assignments_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'user_profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_role_assignments_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_role_assignments_role_key_fkey'
            columns: ['role_key']
            isOneToOne: false
            referencedRelation: 'roles'
            referencedColumns: ['key']
          },
          {
            foreignKeyName: 'user_role_assignments_school_id_fkey'
            columns: ['school_id']
            isOneToOne: false
            referencedRelation: 'schools'
            referencedColumns: ['id']
          },
        ]
      }
      school_memberships: {
        Row: SchoolMembershipRow
        Insert: never
        Update: never
        Relationships: [
          {
            foreignKeyName: 'school_memberships_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'user_profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'school_memberships_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'school_memberships_school_id_fkey'
            columns: ['school_id']
            isOneToOne: false
            referencedRelation: 'schools'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: DatabaseFunctions
    Enums: {
      role_key: RoleKey
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

