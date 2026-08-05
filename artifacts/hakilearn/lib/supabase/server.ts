/**
 * Supabase server client.
 *
 * Uses @supabase/supabase-js directly (not @supabase/ssr).
 * Creates a per-request client that forwards the caller's auth token via the
 * Authorization header so Supabase RLS policies evaluate the correct identity.
 *
 * Build Pack 002 note: session persistence and refresh are implemented once
 * the auth middleware is in place. For now this wrapper establishes the pattern.
 *
 * SECURITY:
 *   - This file must remain server-only. Never import it in 'use client' code.
 *   - The service-role key must NEVER appear here or anywhere in client bundles.
 *   - RLS is the primary authorization boundary; this client uses the anon key.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const AUTH_COOKIE_KEY = 'hl-auth-token'

/**
 * Create a per-request Supabase client that carries the user's auth token.
 *
 * Must be called inside a Server Component, Route Handler, or Server Action —
 * anywhere that `next/headers` cookies() is available.
 */
export async function getSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies()

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    )
  }

  // Extract the user's Supabase access token from cookies.
  // The browser client stores the session JSON under AUTH_COOKIE_KEY.
  let accessToken: string | undefined

  const authCookie = cookieStore.get(AUTH_COOKIE_KEY)
  if (authCookie?.value) {
    try {
      const parsed = JSON.parse(authCookie.value) as {
        access_token?: string
      }
      accessToken = parsed.access_token
    } catch {
      // Cookie is malformed — proceed as anonymous; RLS will deny sensitive data
    }
  }

  return createClient(url, key, {
    global: {
      headers: accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {},
    },
    auth: {
      // Server-side: no session persistence or token refresh
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}
