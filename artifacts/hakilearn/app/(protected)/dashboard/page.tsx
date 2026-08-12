import type { UserProfileRow } from '@/lib/database/types'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/(auth)/login/actions'

type ProfileSelect = Pick<UserProfileRow, 'full_name' | 'email' | 'organization_id'>

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = (await supabase
    .from('user_profiles')
    .select('full_name, email, organization_id')
    .eq('id', user!.id)
    .single()) as { data: ProfileSelect | null; error: unknown }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-sm text-gray-600">Signed in as {profile?.email}</p>
      <form>
        <button formAction={logout} className="mt-4 rounded-md border px-3 py-2 text-sm">
          Sign out
        </button>
      </form>
    </main>
  )
}
