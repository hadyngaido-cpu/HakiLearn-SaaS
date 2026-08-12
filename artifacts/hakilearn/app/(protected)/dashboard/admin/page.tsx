import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/get-user-role'
import { Card, CardContent } from '@/components/ui/card'
import { InviteSection } from './_components/invite-section'

/**
 * Admin dashboard — role guard, platform stats (platform_admin only), and invite form.
 *
 * School admins see a scoped view without platform-wide aggregate metrics.
 * Global org/school/user counts are restricted to platform_admin.
 *
 * Invite data-fetching is delegated to <InviteSection> (an async server component)
 * so that unit tests can await this function without touching invite-specific
 * Supabase queries.
 */

const ALLOWED_ROLES = ['platform_admin', 'school_admin'] as const

export default async function AdminDashboard() {
  const role = await getUserRole()
  if (!role || !(ALLOWED_ROLES as readonly string[]).includes(role)) {
    redirect('/dashboard')
    return null
  }

  // School admins get a scoped view — no platform-wide metrics
  if (role === 'school_admin') {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-[#1C1E21]">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-[#65676B]">
          Manage your school&apos;s teachers and learners.
        </p>
        <InviteSection role="school_admin" />
      </div>
    )
  }

  // Platform admin: show global platform metrics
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
    <div className="p-8">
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

      <InviteSection role="platform_admin" />
    </div>
  )
}
