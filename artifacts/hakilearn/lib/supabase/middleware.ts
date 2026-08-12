import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/database/types'

const ROLE_HOME: Record<string, string> = {
  platform_admin: '/dashboard/admin',
  school_admin: '/dashboard/admin',
  teacher: '/dashboard/teacher',
  learner: '/dashboard/learner',
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname
  const isAuthRoute = path.startsWith('/login')
  const isProtectedRoute = !isAuthRoute && path !== '/'

  if (!user && isProtectedRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && isAuthRoute) {
    const { data } = await supabase
      .from('user_role_assignments')
      .select('roles(key)')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .is('deleted_at', null)
      .limit(1)
      .single()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const roleKey = (data as any)?.roles?.key as string | undefined
    const destination = roleKey ? (ROLE_HOME[roleKey] ?? '/dashboard') : '/dashboard'
    const url = request.nextUrl.clone()
    url.pathname = destination
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
