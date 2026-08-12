import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/(auth)/login/actions'
import type { UserRole } from '@/lib/auth/get-user-role'

const ROLE_LABEL: Record<string, string> = {
  platform_admin: 'Platform Admin',
  school_admin: 'School Admin',
  teacher: 'Teacher',
  learner: 'Learner',
}

const NAV_LINKS = [
  { href: '/dashboard/admin', label: 'Dashboard' },
  { href: '/dashboard/admin/organizations', label: 'Organizations' },
  { href: '/dashboard/admin/schools', label: 'Schools' },
  { href: '/dashboard/admin/users', label: 'Users' },
  { href: '/dashboard/admin/invite', label: 'Invite User' },
]

export default async function NavShell() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('full_name, email')
    .eq('id', user.id)
    .single()

  const { data: roleData } = await supabase
    .from('user_role_assignments')
    .select('roles(key)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)
    .limit(1)
    .single()

  const roleKey = (roleData as any)?.roles?.key as UserRole
  const roleLabel = roleKey ? ROLE_LABEL[roleKey] : 'Unknown'
  const profileData = profile as any

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-60 flex-col bg-[#0A1929]">
      <div className="border-b border-white/10 px-6 py-5">
        <span className="text-lg font-bold text-white">HakiLearn</span>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center rounded-lg px-3 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 px-4 py-4">
        <div className="mb-1 truncate text-sm font-medium text-white">
          {profileData?.full_name || profileData?.email}
        </div>
        <div className="mb-3 text-xs text-white/50">{roleLabel}</div>
        <form>
          <button
            formAction={logout}
            className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm text-white transition-colors hover:bg-white/20"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
