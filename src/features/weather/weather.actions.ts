'use server'
// PROJ-2 server actions. Each one asks requireUser() first; the user id comes only from the
// session, never from the browser (AC-18). Inputs are checked again here (SEC-02, AC-3, AC-21).
import { requireUser } from '@/features/auth/session'
import {
  searchErrorMessage,
  type ForecastResult,
  type RemoveResult,
  type SaveResult,
  type SearchResult,
} from './forecast.rules'
import { getForecastForUser } from './forecast.server'
import { deleteLocation, saveLocation } from './location.data'
import { locationSchema, searchQuerySchema } from './location.schema'
import { searchPlaces } from './openmeteo.integration'

/** Up to 10 places for a search term; stores nothing (AC-2, AC-3, AC-4, AC-15). */
export async function searchLocations(query: unknown): Promise<SearchResult> {
  await requireUser()
  const parsed = searchQuerySchema.safeParse(query)
  if (!parsed.success) return { ok: false, code: 'invalid_input', message: parsed.error.issues[0].message }

  const result = await searchPlaces(parsed.data)
  if (!result.ok) return { ok: false, code: result.code, message: searchErrorMessage(result.code) }
  return { ok: true, hits: result.hits }
}

/** Saves the selected hit as the user's one place, replacing an older one (AC-5, EC-2, EC-6). */
export async function saveSelectedLocation(location: unknown): Promise<SaveResult> {
  const user = await requireUser()
  const parsed = locationSchema.safeParse(location)
  if (!parsed.success) return { ok: false, code: 'invalid_input' }
  return saveLocation(user.id, parsed.data)
}

/** Removes the user's place; already gone counts as success (AC-6). */
export async function removeLocation(): Promise<RemoveResult> {
  const user = await requireUser()
  return deleteLocation(user.id)
}

/** The forecast for the saved place, read on the server (AC-7, AC-11, AC-12, EC-7). */
export async function loadForecast(): Promise<ForecastResult> {
  const user = await requireUser()
  return getForecastForUser(user.id)
}
