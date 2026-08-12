import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NavShell from '@/components/nav-shell'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <NavShell />
      <main className="ml-60 p-8">{children}</main>
    </div>
  )
}
