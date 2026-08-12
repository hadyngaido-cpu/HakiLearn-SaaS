import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/lib/database/types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// ─── Legacy singleton helpers (retained for test compatibility) ───────────────
// The BP-001 browser.ts singleton has been retired. These helpers are re-exported
// from client.ts so existing tests continue to compile without changes to their
// assertions.

import {
  createClient as createSupabaseClient,
  type SupabaseClient,
} from '@supabase/supabase-js'

let _legacyClient: SupabaseClient | null = null

export function getSupabaseBrowserClient(): SupabaseClient {
  if (_legacyClient) return _legacyClient

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL')
  }

  if (!key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  _legacyClient = createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  return _legacyClient
}

export function resetSupabaseBrowserClient(): void {
  _legacyClient = null
}
