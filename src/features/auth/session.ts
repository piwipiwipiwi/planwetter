// PROJ-1 requireUser(): the binding check for the protected area (AC-13, AC-18, EC-4).
// Asks the auth server, so a still-valid token of a signed-out or deleted account is refused.
// Reused by PROJ-2 and PROJ-3.
import 'server-only'
import { isAuthSessionMissingError, type User } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const TIMEOUT_MS = 10_000

export function hasSessionCookie(all: { name: string }[]): boolean {
  return all.some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

async function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('auth_timeout')), TIMEOUT_MS)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** Returns the signed-in user or redirects to /login (with a notice when a session existed). */
export async function requireUser(): Promise<User> {
  const supabase = await createClient()
  const { data, error } = await withTimeout(supabase.auth.getUser())
  if (data?.user) return data.user

  // Outage, not a missing session: let error.tsx show its message instead of a false logout.
  const isOutage =
    error && !isAuthSessionMissingError(error) && (!error.status || error.status >= 500)
  if (isOutage) throw new Error('auth_unavailable')

  const cookieStore = await cookies()
  redirect(hasSessionCookie(cookieStore.getAll()) ? '/login?notice=session-expired' : '/login')
}
