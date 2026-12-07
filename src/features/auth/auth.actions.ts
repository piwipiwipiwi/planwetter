'use server'
// PROJ-1 server actions. Every input is validated here again (SEC-02); the throttle runs before
// Supabase sees a password; every Supabase call gives up after 10 seconds (EC-1).
// Log lines carry a code only — never email, password, token or IP (design.md → Fehler).
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { deleteAuthUser } from './account.data'
import {
  classifyAuthError,
  loginOutcome,
  loginThrottleError,
  messages,
  signInError,
  signUpError,
  signupLimitError,
  unavailableError,
  type AuthErrorKind,
  type AuthFormResult,
  type FieldName,
} from './auth.rules'
import { signInSchema, signUpSchema } from './auth.schema'
import { hasSessionCookie, requireUser } from './session'
import {
  beginLoginAttempt,
  finishLoginAttempt,
  recordSignupAttempt,
  releaseSignupAttempt,
} from './throttle.data'

const SUPABASE_TIMEOUT_MS = 10_000 // not exported: a "use server" file may only export async functions

async function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('supabase_timeout')), SUPABASE_TIMEOUT_MS)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

function fieldErrors(error: z.ZodError): AuthFormResult {
  const result: Partial<Record<FieldName, string>> = {}
  for (const issue of error.issues) {
    const field = issue.path[0] as FieldName
    result[field] ??= issue.message
  }
  return { ok: false, fieldErrors: result }
}

async function clearSessionCookies() {
  const store = await cookies()
  for (const { name } of store.getAll()) {
    if (hasSessionCookie([{ name }])) store.delete(name)
  }
}

export async function signUp(input: unknown): Promise<AuthFormResult> {
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success) return fieldErrors(parsed.error) // nothing is counted (AC-3, AC-4)
  const { email, password, captchaToken } = parsed.data

  let eventId: number
  try {
    const attempt = await recordSignupAttempt()
    if (attempt.status === 'limited') return signupLimitError() // AC-8
    eventId = attempt.eventId
  } catch {
    console.error('auth.signup.unavailable', 'throttle')
    return unavailableError()
  }

  let kind: AuthErrorKind | null = null
  try {
    const supabase = await createClient()
    const { data, error } = await withTimeout(
      supabase.auth.signUp({ email, password, options: { captchaToken } }),
    )
    if (error) kind = classifyAuthError(error)
    // "Confirm email" is off (AC-1), so a new account always comes with a session.
    else if (!data.session) {
      console.error('auth.signup.no_session', 'check_confirm_email_setting')
      kind = 'unavailable'
    }
  } catch {
    kind = 'unavailable'
  }

  if (kind) {
    if (kind === 'unavailable') console.error('auth.signup.unavailable', 'supabase')
    // The slot is counted before Supabase checks the CAPTCHA; a rejected bot check gives it back,
    // so failed Turnstile attempts never use up the five signups per hour (AC-7, AC-8, BUG-5).
    if (kind === 'captcha_failed') await releaseSignupAttempt(eventId)
    return signUpError(kind)
  }
  redirect('/dashboard') // AC-1; the profile row comes from the trigger (AC-2)
}

export async function signIn(input: unknown): Promise<AuthFormResult> {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) return fieldErrors(parsed.error) // nothing is counted (AC-4)
  const { email, password, captchaToken } = parsed.data

  let eventIds: number[]
  try {
    const begin = await beginLoginAttempt(email)
    if (begin.status !== 'allowed') return loginThrottleError(begin) // Supabase is not called
    eventIds = begin.eventIds
  } catch {
    console.error('auth.signin.unavailable', 'throttle')
    return unavailableError()
  }

  let kind: AuthErrorKind | null = null
  try {
    const supabase = await createClient()
    const { error } = await withTimeout(
      supabase.auth.signInWithPassword({ email, password, options: { captchaToken } }),
    )
    if (error) kind = classifyAuthError(error)
  } catch {
    kind = 'unavailable'
  }

  await finishLoginAttempt(eventIds, kind ? loginOutcome(kind) : 'success')

  if (kind) {
    if (kind === 'unavailable') console.error('auth.signin.unavailable', 'supabase')
    return signInError(kind)
  }
  redirect('/dashboard') // AC-9, AC-13
}

export async function signOut(): Promise<void> {
  try {
    const supabase = await createClient()
    const { error } = await withTimeout(supabase.auth.signOut({ scope: 'global' })) // EC-4
    if (error) throw error
  } catch {
    // The global revocation failed; still end the session in this browser at once (AC-17).
    console.error('auth.signout.global_failed', 'cleared_locally')
    await clearSessionCookies()
  }
  redirect('/login?notice=signed-out')
}

export type DeleteAccountResult = { ok: false; message: string }

export async function deleteAccount(): Promise<DeleteAccountResult> {
  const user = await requireUser() // own id from the auth server, never from the form
  const { ok } = await deleteAuthUser(user.id)
  if (!ok) return { ok: false, message: messages.deleteFailed } // user stays signed in
  await clearSessionCookies()
  redirect('/login?notice=account-deleted') // AC-22
}
