import { createClient } from '@/lib/supabase/server'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { inviteUser } from '@/lib/actions/invite-user'

export default async function InvitePage() {
  const supabase = await createClient()
  const { data: schools } = await supabase
    .from('schools')
    .select('id, name, organization_id')
    .eq('is_active', true)
    .order('name')

  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, name')
    .eq('is_active', true)
    .order('name')

  async function handleInvite(formData: FormData) {
    'use server'
    const role = formData.get('role') as
      | 'platform_admin'
      | 'school_admin'
      | 'teacher'
      | 'learner'
    const schoolId = formData.get('school_id') as string
    const orgId = formData.get('organization_id') as string

    await inviteUser({
      email: formData.get('email') as string,
      fullName: formData.get('full_name') as string,
      organizationId: orgId,
      role,
      schoolId: schoolId || undefined,
    })
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-[#1C1E21]">Invite User</h1>
      <p className="mt-1 text-sm text-[#65676B]">Send an invitation email to a new user.</p>
      <Card className="mt-6">
        <CardHeader>
          <h2 className="font-medium text-[#1C1E21]">User details</h2>
        </CardHeader>
        <CardContent>
          <form action={handleInvite} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#1C1E21]">Full name</label>
              <input
                name="full_name"
                required
                className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#1C1E21]">Email</label>
              <input
                name="email"
                type="email"
                required
                className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#1C1E21]">Organization</label>
              <select
                name="organization_id"
                required
                className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
              >
                <option value="">Select organization</option>
                {orgs?.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#1C1E21]">Role</label>
              <select
                name="role"
                required
                className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
              >
                <option value="">Select role</option>
                <option value="platform_admin">Platform Admin</option>
                <option value="school_admin">School Admin</option>
                <option value="teacher">Teacher</option>
                <option value="learner">Learner</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#1C1E21]">
                School (required for non-platform roles)
              </label>
              <select
                name="school_id"
                className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
              >
                <option value="">Select school</option>
                {schools?.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#1877F2] px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1664D9]"
            >
              Send invitation
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}