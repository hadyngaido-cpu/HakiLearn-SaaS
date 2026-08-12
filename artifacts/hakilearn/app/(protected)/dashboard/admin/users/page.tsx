import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/get-user-role'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { UserProfileRow, UserRoleAssignmentRow } from '@/lib/database/types'

type UserSummary = Pick<UserProfileRow, 'id' | 'full_name' | 'email' | 'is_active' | 'created_at'>
type RoleSummary = Pick<UserRoleAssignmentRow, 'user_id' | 'role_key' | 'school_id'> & {
  schools: { name: string } | null
}

export default async function UsersPage() {
  const role = await getUserRole()
  if (role !== 'platform_admin' && role !== 'school_admin') redirect('/dashboard')

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Get the caller's role assignment to scope queries
  const { data: assignments } = await supabase
    .from('user_role_assignments')
    .select('organization_id, school_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const primaryAssignment = (assignments as any)?.[0] as
    | { organization_id: string; school_id: string | null }
    | undefined

  if (!primaryAssignment) redirect('/dashboard')

  const { organization_id: orgId, school_id: schoolId } = primaryAssignment

  // Fetch users scoped to the caller's organization
  const { data: usersRaw } = await supabase
    .from('user_profiles')
    .select('id, full_name, email, is_active, created_at, organization_id')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })

  const users = usersRaw as UserSummary[] | null

  // Fetch role assignments; school_admins only see their school's users
  let rolesQuery = supabase
    .from('user_role_assignments')
    .select('user_id, role_key, school_id, schools(name)')
    .eq('is_active', true)
    .is('deleted_at', null)

  if (role === 'school_admin' && schoolId) {
    rolesQuery = rolesQuery.eq('school_id', schoolId) as typeof rolesQuery
  }

  const { data: rolesRaw } = await rolesQuery
  const roles = rolesRaw as RoleSummary[] | null

  const roleMap = new Map(roles?.map((r) => [r.user_id, r]))

  // For school_admin: only show users who have a role assignment in their school
  const visibleUsers =
    role === 'school_admin' ? (users ?? []).filter((u) => roleMap.has(u.id)) : (users ?? [])

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1E21]">Users</h1>
          <p className="mt-1 text-sm text-[#65676B]">{visibleUsers.length} total</p>
        </div>
      </div>
      <Card className="mt-6">
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E6EB]">
                <th className="pb-3 text-left font-medium text-[#65676B]">Name</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Email</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Role</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">School</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((u) => {
                const userRole = roleMap.get(u.id)
                return (
                  <tr key={u.id} className="border-b border-[#E4E6EB] last:border-0">
                    <td className="py-3 font-medium text-[#1C1E21]">{u.full_name || '—'}</td>
                    <td className="py-3 text-[#65676B]">{u.email}</td>
                    <td className="py-3">
                      {userRole ? (
                        <Badge variant="active">{userRole.role_key.replace('_', ' ')}</Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 text-[#65676B]">{userRole?.schools?.name ?? '—'}</td>
                    <td className="py-3">
                      <Badge variant={u.is_active ? 'active' : 'inactive'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
