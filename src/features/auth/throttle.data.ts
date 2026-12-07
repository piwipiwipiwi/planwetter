// PROJ-1 throttle access (AC-8, AC-11, AC-12): keys are SHA-256 hashes, the counting itself
// happens atomically in the database functions from the auth_throttle migration.
import 'server-only'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { normalizeEmail, type LoginThrottleRejection } from './auth.rules'

/**
 * Source key for AC-8/AC-12. Next.js keeps a client-supplied `x-forwarded-for` as is and only
 * fills it from the socket when it is missing (next/dist/server/base-server.js), so no header
 * value is trustworthy here. The app runs locally without a proxy in front, so every request
 * counts as the one fixed source `local` (design.md → Bestimmung der Quelle).
 */
export const SOURCE_KEY = 'local'

export function hashKey(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

export function accountHash(email: string): string {
  return hashKey(normalizeEmail(email))
}

export function sourceHash(): string {
  return hashKey(SOURCE_KEY)
}

const beginResult = z.discriminatedUnion('status', [
  z.object({ status: z.literal('allowed'), event_ids: z.array(z.number().int()).length(2) }),
  z.object({ status: z.literal('locked'), retry_after_seconds: z.number() }),
  z.object({ status: z.literal('busy') }),
])

const signupResult = z.discriminatedUnion('status', [
  z.object({ status: z.literal('allowed'), event_id: z.number().int() }),
  z.object({ status: z.literal('limited'), retry_after_seconds: z.number() }),
])

export type BeginLoginResult =
  | { status: 'allowed'; eventIds: number[] }
  | LoginThrottleRejection

/** „Anmeldeversuch beginnen“. Throws when the database cannot be reached (caller → EC-1). */
export async function beginLoginAttempt(email: string): Promise<BeginLoginResult> {
  const { data, error } = await createAdminClient().rpc('begin_login_attempt', {
    p_account_hash: accountHash(email),
    p_source_hash: sourceHash(),
  })
  if (error) throw new Error(`begin_login_attempt failed: ${error.code ?? 'unknown'}`)
  const result = beginResult.parse(data)
  switch (result.status) {
    case 'allowed':
      return { status: 'allowed', eventIds: result.event_ids }
    case 'locked':
      return { status: 'locked', retryAfterSeconds: result.retry_after_seconds }
    default:
      return { status: 'busy' }
  }
}

/**
 * „Anmeldeversuch abschließen“. Never throws: if the database is briefly gone, the reservation
 * expires after 30 seconds by itself and does not count as a failure (design.md → signIn).
 */
export async function finishLoginAttempt(
  eventIds: number[],
  outcome: 'success' | 'not_counted' | 'failed',
): Promise<void> {
  try {
    const { error } = await createAdminClient().rpc('finish_login_attempt', {
      p_event_ids: eventIds,
      p_outcome: outcome,
    })
    if (error) console.error('auth.throttle.finish_failed', error.code ?? 'unknown')
  } catch {
    console.error('auth.throttle.finish_failed', 'unreachable')
  }
}

export type SignupAttemptResult =
  | { status: 'allowed'; eventId: number }
  | { status: 'limited'; retryAfterSeconds: number }

/** „Registrierungsversuch verbuchen“. Throws when the database cannot be reached (caller → EC-1). */
export async function recordSignupAttempt(): Promise<SignupAttemptResult> {
  const { data, error } = await createAdminClient().rpc('record_signup_attempt', {
    p_source_hash: sourceHash(),
  })
  if (error) throw new Error(`record_signup_attempt failed: ${error.code ?? 'unknown'}`)
  const result = signupResult.parse(data)
  return result.status === 'allowed'
    ? { status: 'allowed', eventId: result.event_id }
    : { status: 'limited', retryAfterSeconds: result.retry_after_seconds }
}

/**
 * Gives back the slot of a signup the bot check rejected (AC-7, BUG-5). Never throws: if it
 * fails, the attempt simply stays counted, which is the safe direction.
 */
export async function releaseSignupAttempt(eventId: number): Promise<void> {
  try {
    const { error } = await createAdminClient().rpc('release_signup_attempt', { p_event_id: eventId })
    if (error) console.error('auth.throttle.release_failed', error.code ?? 'unknown')
  } catch {
    console.error('auth.throttle.release_failed', 'unreachable')
  }
}
