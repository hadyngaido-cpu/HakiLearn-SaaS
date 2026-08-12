import { redirect } from 'next/navigation'
import { getUserRole } from '@/lib/auth/get-user-role'

export default async function TeacherDashboard() {
  const role = await getUserRole()
  if (role !== 'teacher') redirect('/dashboard')

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Teacher Dashboard</h1>
      <p className="mt-2 text-sm text-gray-600">
        View your classes and diagnostic results.
      </p>
    </div>
  )
}
