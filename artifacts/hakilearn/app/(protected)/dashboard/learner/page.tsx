import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'

export default async function LearnerDashboard() {
  const role = await getUserRole()
  if (role !== 'learner') redirect('/dashboard')

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">My Learning</h1>
      <p className="mt-2 text-sm text-gray-600">Your activities and progress.</p>
    </div>
  )
}
