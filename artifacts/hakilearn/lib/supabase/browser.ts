'use client'

/**
 * Supabase browser client.
 *
 * Uses @supabase/supabase-js directly (not @supabase/ssr).
 * The client is a singleton per browser tab — do not call createClient
 * inside a render cycle.
 *
 * This module is client-only ('use client'). Do not import it in Server
 * Components or API routes; use lib/supabase/server.ts there instead.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

/**
 * Return the singleton Supabase browser client.
 * Throws if the required environment variables are absent.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
        'Check .env.example for required variables.'
    )
  }

  _client = createClient(url, key, {
    auth: {
      // Store session under a namespaced key to avoid conflicts
      storageKey: 'hl-auth-token',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })

  return _client
}

/**
 * Reset the client singleton.
 * Used in tests and after sign-out to ensure a clean state.
 */
export function resetSupabaseBrowserClient(): void {
  _client = null
}
