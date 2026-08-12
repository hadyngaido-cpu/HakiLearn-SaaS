'use server'

import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database/types'

type InvitePayload = {
  email: string
  fullName: string
  role: 'platform_admin' | 'school_admin' | 'teacher' | 'learner'
  schoolId?: string
  // organizationId is intentionally absent: the action resolves it from the
  // caller's authorized role assignment so the client cannot supply an
  // arbitrary tenant.
}

export async function inviteUser(payload: InvitePayload) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthenticated' }

  const { data: callerRoles } = await supabase
    .from('user_role_assignments')
    .select('roles(key), organization_id, school_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const platformAdminAssignment = callerRoles?.find((r: any) => r.roles?.key === 'platform_admin') as
    | { organization_id: string; school_id: string | null }
    | undefined

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const schoolAdminAssignment = callerRoles?.find(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => r.roles?.key === 'school_admin' && r.school_id === payload.schoolId
  ) as { organization_id: string; school_id: string } | undefined

  const isPlatformAdmin = !!platformAdminAssignment
  const isSchoolAdmin = !!schoolAdminAssignment

  if (!isPlatformAdmin && !isSchoolAdmin) {
    return { error: 'Unauthorized' }
  }

  if (!isPlatformAdmin && ['platform_admin', 'school_admin'].includes(payload.role)) {
    return { error: 'School admins may only invite teachers and learners' }
  }

  if (
    ['teacher', 'learner', 'school_admin'].includes(payload.role) &&
    !payload.schoolId
  ) {
    return { error: 'school_id is required for this role' }
  }

  // Resolve organizationId from the server-side assignment — never trust the client.
  const organizationId = (platformAdminAssignment ?? schoolAdminAssignment)?.organization_id
  if (!organizationId) return { error: 'Cannot determine organization' }

  const adminClient = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await adminClient.auth.admin.inviteUserByEmail(payload.email, {
    data: {
      organization_id: organizationId,
      role: payload.role,
      school_id: payload.schoolId ?? null,
      full_name: payload.fullName,
    },
  })

  if (error) return { error: error.message }
  return { success: true }
}
