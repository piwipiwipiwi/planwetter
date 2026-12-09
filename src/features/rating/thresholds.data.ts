// PROJ-3: the user's limits, always through the user's own client so RLS applies (AC-12). Never the
// admin client. Like PROJ-2, every call gives up after 10 seconds; database errors become
// storage_failed with one log line carrying the code only.
import 'server-only'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { Thresholds } from './thresholds.schema'

const TIMEOUT_MS = 10_000

const COLUMN = {
  maxTempYellow: 'max_temp_yellow',
  maxTempRed: 'max_temp_red',
  minTempYellow: 'min_temp_yellow',
  minTempRed: 'min_temp_red',
  precipProbYellow: 'precip_prob_yellow',
  precipProbRed: 'precip_prob_red',
  precipSumYellow: 'precip_sum_yellow',
  precipSumRed: 'precip_sum_red',
  windYellow: 'wind_yellow',
  windRed: 'wind_red',
} as const satisfies Record<keyof Thresholds, string>

const COLUMNS = Object.values(COLUMN).join(', ')

// numeric columns may arrive as numbers or numeric strings; anything else is broken data.
const value = z.union([z.number(), z.string().regex(/^-?\d+(\.\d+)?$/)]).transform(Number)
const rowSchema = z.object(Object.fromEntries(Object.values(COLUMN).map((c) => [c, value])) as Record<string, typeof value>)

type Failure = { ok: false; code: 'storage_failed' }

function fail(operation: string): Failure {
  console.error('rating.thresholds', operation, 'storage_failed')
  return { ok: false, code: 'storage_failed' }
}

function fromRow(row: unknown): Thresholds | null {
  const parsed = rowSchema.safeParse(row)
  if (!parsed.success) return null
  const data = parsed.data as Record<string, number>
  return Object.fromEntries(Object.entries(COLUMN).map(([key, column]) => [key, data[column]])) as Thresholds
}

function toRow(thresholds: Thresholds): Record<string, number> {
  return Object.fromEntries(Object.entries(COLUMN).map(([key, column]) => [column, thresholds[key as keyof Thresholds]]))
}

/** The user's saved limits, or null when none are saved (AC-1). */
export async function getThresholds(userId: string): Promise<{ ok: true; thresholds: Thresholds | null } | Failure> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('weather_thresholds')
      .select(COLUMNS)
      .eq('user_id', userId)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle()
    if (error) return fail('get')
    if (!data) return { ok: true, thresholds: null }
    const thresholds = fromRow(data)
    return thresholds ? { ok: true, thresholds } : fail('get')
  } catch {
    return fail('get')
  }
}

/** Creates or replaces the user's one set of limits in a single step (AC-2, EC-3). */
export async function saveThresholds(
  userId: string,
  thresholds: Thresholds,
): Promise<{ ok: true; thresholds: Thresholds } | Failure> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('weather_thresholds')
      .upsert({ user_id: userId, ...toRow(thresholds), updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      .select(COLUMNS)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .single()
    if (error || !data) return fail('save')
    const saved = fromRow(data)
    return saved ? { ok: true, thresholds: saved } : fail('save')
  } catch {
    return fail('save')
  }
}
