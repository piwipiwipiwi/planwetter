// PROJ-2 getForecastForUser(): the saved place's coordinates come from the database, never from the
// browser (AC-7, EC-7). Also the interface for PROJ-3, which evaluates a freshly fetched forecast.
import 'server-only'
import { toForecast, type ForecastResult } from './forecast.rules'
import { getSavedLocation } from './location.data'
import { fetchDailyForecast } from './openmeteo.integration'

export async function getForecastForUser(userId: string, now: () => Date = () => new Date()): Promise<ForecastResult> {
  const saved = await getSavedLocation(userId)
  if (!saved.ok) return { ok: false, code: 'storage_failed' }
  if (!saved.location) return { ok: false, code: 'no_location' }

  const { latitude, longitude } = saved.location
  const result = await fetchDailyForecast(latitude, longitude)
  if (!result.ok) return { ok: false, code: result.code }
  // The fetch time is when the checked answer was there (AC-10).
  return { ok: true, forecast: toForecast(saved.location, result.days, now()) }
}
