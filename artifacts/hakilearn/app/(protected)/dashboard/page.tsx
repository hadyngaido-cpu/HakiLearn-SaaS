import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'

const ROLE_HOME: Record<string, string> = {
  platform_admin: '/dashboard/admin',
  school_admin: '/dashboard/admin',
  teacher: '/dashboard/teacher',
  learner: '/dashboard/learner',
}

export default async function DashboardPage() {
  const role = await getUserRole()
  const destination = role ? (ROLE_HOME[role] ?? '/dashboard/admin') : '/login'
  redirect(destination)
}
