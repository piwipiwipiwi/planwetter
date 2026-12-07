// Service-role Supabase client — server only, never imported by client code.
// Used for the throttle functions (executable by service_role only) and the account deletion.
// The key is read from the server env at call time; it must never carry a NEXT_PUBLIC_ prefix.
import 'server-only'
import { createClient } from '@supabase/supabase-js'

/** Every admin call gives up after 10 seconds (EC-1). */
export const ADMIN_TIMEOUT_MS = 10_000

const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(ADMIN_TIMEOUT_MS) })

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase admin client is not configured')
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchWithTimeout },
  })
}
