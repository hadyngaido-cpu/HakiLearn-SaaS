import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'
import { InviteSection } from '../_components/invite-section'

/**
 * Dedicated /dashboard/admin/invite page.
 * Reuses InviteSection so both routes share one implementation.
 * The admin layout has already verified the role; this guard is
 * defence-in-depth for direct page renders (e.g. tests, direct fetch).
 */

const ALLOWED_ROLES = ['platform_admin', 'school_admin'] as const

export default async function InvitePage() {
  const role = await getUserRole()
  if (!role || !(ALLOWED_ROLES as readonly string[]).includes(role)) {
    redirect('/dashboard')
    return null
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Invite a user</h1>
      <p className="mt-2 text-sm text-gray-600">
        Send an invitation email to a new teacher or learner.
      </p>

      <InviteSection role={role as 'platform_admin' | 'school_admin'} />
    </div>
  )
}
