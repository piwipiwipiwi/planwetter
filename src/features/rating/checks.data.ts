// PROJ-3: the user's last check. Reading goes through the user's own client so RLS applies (AC-12).
// Writing is server-only (BUG-1): signed-in users have no INSERT/UPDATE on weather_checks, so a check
// cannot be made up through the REST API. saveCheck writes through the service-role client; the user
// id must come from requireUser(), never from the browser. Writes exactly the snapshot fields of the
// data model — no coordinates (AC-15).
import 'server-only'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { RatedDay } from './rating.rules'
import type { Thresholds } from './thresholds.schema'

const TIMEOUT_MS = 10_000
export const CHECK_SOURCE = 'Open-Meteo'

export type CheckToSave = {
  /** Server time of the check, ISO 8601 (AC-8). */
  checkedAt: string
  location: { name: string; region: string | null; country: string }
  days: RatedDay[]
  thresholds: Thresholds
}

export type LastCheckSummary = { checkedAt: string; name: string }

type Failure = { ok: false; code: 'storage_failed' }

function fail(operation: string): Failure {
  console.error('rating.checks', operation, 'storage_failed')
  return { ok: false, code: 'storage_failed' }
}

/**
 * Creates or replaces the user's one check (AC-8, EC-3). Fails when the place is gone (AC-14).
 * `userId` must come from requireUser(): the service-role client does not apply RLS.
 */
export async function saveCheck(userId: string, check: CheckToSave): Promise<{ ok: true } | Failure> {
  // Picked field by field so nothing beyond the snapshot ever reaches the table (AC-15).
  const row = {
    user_id: userId,
    checked_at: check.checkedAt,
    source: CHECK_SOURCE,
    name: check.location.name,
    region: check.location.region,
    country: check.location.country,
    days: check.days.map(({ date, values, level, reasons }) => ({
      date,
      values,
      level,
      reasons: reasons.map(({ rule, level: reasonLevel, value, limit }) => ({ rule, level: reasonLevel, value, limit })),
    })),
    thresholds: check.thresholds,
  }
  try {
    const { error } = await createAdminClient()
      .from('weather_checks')
      .upsert(row, { onConflict: 'user_id' })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    return error ? fail('save') : { ok: true }
  } catch {
    return fail('save')
  }
}

const summarySchema = z.object({ checked_at: z.string().min(1), name: z.string().min(1) })

/** Time and place name of the last check, or null when there is none (AC-9). */
export async function getLastCheckSummary(
  userId: string,
): Promise<{ ok: true; summary: LastCheckSummary | null } | Failure> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('weather_checks')
      .select('checked_at, name')
      .eq('user_id', userId)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle()
    if (error) return fail('get')
    if (!data) return { ok: true, summary: null }
    const parsed = summarySchema.safeParse(data)
    return parsed.success ? { ok: true, summary: { checkedAt: parsed.data.checked_at, name: parsed.data.name } } : fail('get')
  } catch {
    return fail('get')
  }
}
