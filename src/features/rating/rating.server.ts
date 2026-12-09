// PROJ-3 getForecastWithRating(): one server call fetches the forecast (PROJ-2), rates it with the
// saved limits and stores exactly the rating it returns (AC-8). The browser never sends values
// to rate or store (SEC-02). No rating without saved limits, never with suggestions (EC-8).
import 'server-only'
import type { ForecastResult } from '@/features/weather/forecast.rules'
import { getForecastForUser } from '@/features/weather/forecast.server'
import { getLastCheckSummary, saveCheck, type LastCheckSummary } from './checks.data'
import { rateForecast, type RatedDay } from './rating.rules'
import { getThresholds } from './thresholds.data'

export type RatingOutcome =
  | { status: 'ok'; days: RatedDay[]; checkedAt: string; saved: boolean }
  | { status: 'no_thresholds' }
  | { status: 'unavailable'; summary: LastCheckSummary | null }

/** PROJ-2's forecast result with the rating beside it — the PROJ-2 card can show it unchanged. */
export type ForecastWithRating = ForecastResult & { rating: RatingOutcome }

export async function getForecastWithRating(userId: string, now: () => Date = () => new Date()): Promise<ForecastWithRating> {
  const forecast = await getForecastForUser(userId, now)

  if (!forecast.ok) {
    // No place: neither rating nor a hint about an old check (AC-10, EC-9).
    if (forecast.code === 'no_location') return { ...forecast, rating: { status: 'unavailable', summary: null } }
    // Forecast failed: nothing rated, nothing stored, only the hint about the last check (AC-9, EC-5).
    const last = await getLastCheckSummary(userId)
    return { ...forecast, rating: { status: 'unavailable', summary: last.ok ? last.summary : null } }
  }

  const limits = await getThresholds(userId)
  // Reading the limits failed: no rating, and never one with the suggested values (EC-8).
  if (!limits.ok) return { ...forecast, rating: { status: 'unavailable', summary: null } }
  if (!limits.thresholds) return { ...forecast, rating: { status: 'no_thresholds' } }

  const days = rateForecast(forecast.forecast.days, limits.thresholds)
  const checkedAt = now().toISOString()
  const { name, region, country } = forecast.forecast.location
  const stored = await saveCheck(userId, { checkedAt, location: { name, region, country }, days, thresholds: limits.thresholds })
  return { ...forecast, rating: { status: 'ok', days, checkedAt, saved: stored.ok } }
}
