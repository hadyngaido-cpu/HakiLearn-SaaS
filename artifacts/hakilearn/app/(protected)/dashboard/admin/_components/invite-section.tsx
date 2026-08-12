import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { InviteForm } from './invite-form'

/**
 * Server component: resolves the caller's school context from Supabase
 * and renders the InviteForm. organizationId is intentionally NOT passed
 * to the client — the inviteUser server action derives it from the caller's
 * authorized role assignment.
 *
 * Kept separate from AdminDashboard so that the role-guard test can await
 * AdminDashboard() without touching the Supabase client for invite data.
 */
export async function InviteSection({
  role,
}: {
  role: 'platform_admin' | 'school_admin'
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: assignments } = await supabase
    .from('user_role_assignments')
    .select('organization_id, school_id, roles(key)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminAssignment = assignments?.find((a: any) =>
    ['platform_admin', 'school_admin'].includes(a.roles?.key)
  ) as { organization_id: string; school_id: string | null } | undefined

  if (!adminAssignment) redirect('/dashboard')

  const organizationId = adminAssignment.organization_id

  let schools: { id: string; name: string }[] = []

  if (role === 'platform_admin') {
    const { data } = await supabase
      .from('schools')
      .select('id, name')
      .eq('organization_id', organizationId)
      .eq('is_active', true)
      .is('deleted_at', null)
      .order('name')
    schools = data ?? []
  } else {
    const schoolId = adminAssignment.school_id
    if (schoolId) {
      const { data } = await supabase
        .from('schools')
        .select('id, name')
        .eq('id', schoolId)
        .single()
      if (data) schools = [data]
    }
  }

  const defaultSchoolId =
    role === 'school_admin' ? (adminAssignment.school_id ?? undefined) : undefined

  return (
    <InviteForm
      callerRole={role}
      schools={schools}
      defaultSchoolId={defaultSchoolId}
    />
  )
}
