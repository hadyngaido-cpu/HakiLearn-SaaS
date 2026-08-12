import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/get-user-role'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { SchoolRow } from '@/lib/database/types'

type SchoolSummary = Pick<SchoolRow, 'id' | 'name' | 'slug' | 'is_active' | 'created_at'> & {
  organizations: { name: string } | null
}

export default async function SchoolsPage() {
  const role = await getUserRole()
  if (role !== 'platform_admin' && role !== 'school_admin') redirect('/dashboard')

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  let query = supabase
    .from('schools')
    .select('id, name, slug, is_active, created_at, organization_id, organizations(name)')
    .order('created_at', { ascending: false })

  if (role === 'school_admin') {
    // Scope to the admin's own school(s) via their role assignment
    const { data: assignments } = await supabase
      .from('user_role_assignments')
      .select('school_id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .is('deleted_at', null)

    const schoolIds = (assignments ?? [])
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((a: any) => a.school_id)
      .filter(Boolean) as string[]

    if (schoolIds.length === 0) {
      return (
        <div className="p-8">
          <h1 className="text-2xl font-bold text-[#1C1E21]">Schools</h1>
          <p className="mt-4 text-sm text-[#65676B]">No schools are assigned to your account.</p>
        </div>
      )
    }

    query = query.in('id', schoolIds) as typeof query
  }

  const { data: raw } = await query
  const schools = raw as SchoolSummary[] | null

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1E21]">Schools</h1>
          <p className="mt-1 text-sm text-[#65676B]">{schools?.length ?? 0} total</p>
        </div>
      </div>
      <Card className="mt-6">
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E6EB]">
                <th className="pb-3 text-left font-medium text-[#65676B]">Name</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Organization</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Slug</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Status</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Created</th>
              </tr>
            </thead>
            <tbody>
              {schools?.map((school) => (
                <tr key={school.id} className="border-b border-[#E4E6EB] last:border-0">
                  <td className="py-3 font-medium text-[#1C1E21]">{school.name}</td>
                  <td className="py-3 text-[#65676B]">{school.organizations?.name ?? '—'}</td>
                  <td className="py-3 text-[#65676B]">{school.slug}</td>
                  <td className="py-3">
                    <Badge variant={school.is_active ? 'active' : 'inactive'}>
                      {school.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3 text-[#65676B]">
                    {new Date(school.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
