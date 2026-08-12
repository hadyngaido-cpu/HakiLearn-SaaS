import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'

const ALLOWED_ROLES = ['platform_admin', 'school_admin']

export default async function AdminDashboard() {
  const role = await getUserRole()
  if (!role || !ALLOWED_ROLES.includes(role)) redirect('/dashboard')

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
      <p className="mt-2 text-sm text-gray-600">
        Manage organizations, schools, and users.
      </p>
    </div>
  )
}
