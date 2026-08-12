import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/(auth)/login/actions'
import type { UserRole } from '@/lib/auth/get-user-role'

const ROLE_LABEL: Record<string, string> = {
  platform_admin: 'Platform Admin',
  school_admin: 'School Admin',
  teacher: 'Teacher',
  learner: 'Learner',
}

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const roleKey = (roleData as any)?.roles?.key as UserRole
  const roleLabel = roleKey ? ROLE_LABEL[roleKey] : 'Unknown'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const profileAny = profile as any
  const displayName = (profileAny?.full_name || profileAny?.email) as string | undefined

  return (
    <nav className="flex items-center justify-between border-b px-6 py-3">
      <span className="text-sm font-semibold">HakiLearn</span>
      <div className="flex items-center gap-4 text-sm">
        <span className="text-gray-600">{displayName}</span>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">
          {roleLabel}
        </span>
        <form>
          <button formAction={logout} className="text-gray-500 hover:text-black">
            Sign out
          </button>
        </form>
      </div>
    </nav>
  )
}
