import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/get-user-role'
import { Card, CardContent } from '@/components/ui/card'

const ALLOWED_ROLES = ['platform_admin', 'school_admin']

export default async function AdminDashboard() {
  const role = await getUserRole()
  if (!role || !ALLOWED_ROLES.includes(role)) redirect('/dashboard')

  const supabase = await createClient()

  const [{ count: orgCount }, { count: schoolCount }, { count: userCount }] =
    await Promise.all([
      supabase.from('organizations').select('*', { count: 'exact', head: true }),
      supabase.from('schools').select('*', { count: 'exact', head: true }),
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
    ])

  const stats = [
    { label: 'Organizations', value: orgCount ?? 0 },
    { label: 'Schools', value: schoolCount ?? 0 },
    { label: 'Users', value: userCount ?? 0 },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1C1E21]">Dashboard</h1>
      <p className="mt-1 text-sm text-[#65676B]">HakiLearn platform overview</p>
      <div className="mt-6 grid grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent>
              <p className="text-sm text-[#65676B]">{stat.label}</p>
              <p className="mt-1 text-3xl font-bold text-[#1877F2]">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
