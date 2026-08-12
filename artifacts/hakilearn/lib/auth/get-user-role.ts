import { createClient } from '@/lib/supabase/server'

export type UserRole = 'platform_admin' | 'school_admin' | 'teacher' | 'learner' | null

export async function getUserRole(): Promise<UserRole> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('user_role_assignments')
    .select('roles(key)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .is('deleted_at', null)
    .limit(1)
    .single()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any)?.roles?.key ?? null
}
