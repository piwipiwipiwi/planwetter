// PROJ-2: the saved place, always through the user's own client so RLS applies (AC-17). Never the
// admin client. Every call gives up after 10 seconds, like PROJ-1's Supabase calls. Database
// errors become storage_failed with one log line carrying the code only.
import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { locationSchema, type SavedLocation } from './location.schema'

const TIMEOUT_MS = 10_000
const COLUMNS = 'name, region, country, latitude, longitude'

type Failure = { ok: false; code: 'storage_failed' }

function fail(operation: string): Failure {
  console.error('weather.location', operation, 'storage_failed')
  return { ok: false, code: 'storage_failed' }
}

/** The user's place, or null when none is saved. */
export async function getSavedLocation(userId: string): Promise<{ ok: true; location: SavedLocation | null } | Failure> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('saved_locations')
      .select(COLUMNS)
      .eq('user_id', userId)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle()
    if (error) return fail('get')
    if (!data) return { ok: true, location: null }
    const parsed = locationSchema.safeParse(data)
    return parsed.success ? { ok: true, location: parsed.data } : fail('get')
  } catch {
    return fail('get')
  }
}

/** Creates or replaces the user's one place in a single step (EC-2, EC-6). */
export async function saveLocation(
  userId: string,
  location: SavedLocation,
): Promise<{ ok: true; location: SavedLocation } | Failure> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('saved_locations')
      .upsert({ user_id: userId, ...location }, { onConflict: 'user_id' })
      .select(COLUMNS)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .single()
    if (error || !data) return fail('save')
    const parsed = locationSchema.safeParse(data)
    return parsed.success ? { ok: true, location: parsed.data } : fail('save')
  } catch {
    return fail('save')
  }
}

/** Removes the user's place; no place is success too (AC-6, removed in another tab). */
export async function deleteLocation(userId: string): Promise<{ ok: true } | Failure> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('saved_locations')
      .delete()
      .eq('user_id', userId)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    return error ? fail('delete') : { ok: true }
  } catch {
    return fail('delete')
  }
}
