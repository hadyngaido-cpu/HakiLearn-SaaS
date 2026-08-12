import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'

/**
 * Admin layout — guards every route under /dashboard/admin.
 *
 * Next.js App Router runs this for every request to any admin sub-route,
 * so individual pages do not need to repeat the role check. Individual
 * pages that perform data-fetching still scope their queries to the
 * caller's organization/school for defence-in-depth.
 */

const ALLOWED_ROLES = ['platform_admin', 'school_admin']

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const role = await getUserRole()
  if (!role || !ALLOWED_ROLES.includes(role)) redirect('/dashboard')
  return <>{children}</>
}
