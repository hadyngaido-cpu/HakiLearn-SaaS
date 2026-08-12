'use server'

import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database/types'

type InvitePayload = {
  email: string
  fullName: string
  organizationId: string
  role: 'platform_admin' | 'school_admin' | 'teacher' | 'learner'
  schoolId?: string
}

export async function inviteUser(payload: InvitePayload) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthenticated' }

  const { data: callerRoles } = await supabase
    .from('user_role_assignments')
    .select('roles(key), school_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)

  const isPlatformAdmin = callerRoles?.some(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => r.roles?.key === 'platform_admin'
  )
  const isSchoolAdmin = callerRoles?.some(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => r.roles?.key === 'school_admin' && r.school_id === payload.schoolId
  )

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

  const adminClient = createAdminClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await adminClient.auth.admin.inviteUserByEmail(payload.email, {
    data: {
      organization_id: payload.organizationId,
      role: payload.role,
      school_id: payload.schoolId ?? null,
      full_name: payload.fullName,
    },
  })

  if (error) return { error: error.message }
  return { success: true }
}
