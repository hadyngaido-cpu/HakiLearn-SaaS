import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function UsersPage() {
  const supabase = await createClient()
  const { data: users } = await supabase
    .from('user_profiles')
    .select('id, full_name, email, is_active, created_at, organization_id')
    .order('created_at', { ascending: false })

  const { data: roles } = await supabase
    .from('user_role_assignments')
    .select('user_id, role_key, school_id, schools(name)')
    .eq('is_active', true)
    .is('deleted_at', null)

  const roleMap = new Map(roles?.map((r) => [r.user_id, r]))

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1E21]">Users</h1>
          <p className="mt-1 text-sm text-[#65676B]">{users?.length ?? 0} total</p>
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
              {users?.map((user) => {
                const role = roleMap.get(user.id)
                return (
                  <tr key={user.id} className="border-b border-[#E4E6EB] last:border-0">
                    <td className="py-3 font-medium text-[#1C1E21]">{user.full_name || '—'}</td>
                    <td className="py-3 text-[#65676B]">{user.email}</td>
                    <td className="py-3">
                      {role ? (
                        <Badge variant="active">{role.role_key.replace('_', ' ')}</Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 text-[#65676B]">
                      {(role?.schools as any)?.name ?? '—'}
                    </td>
                    <td className="py-3">
                      <Badge variant={user.is_active ? 'active' : 'inactive'}>
                        {user.is_active ? 'Active' : 'Inactive'}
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