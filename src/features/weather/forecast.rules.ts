// PROJ-2 display rules and result types (AC-3, AC-4, AC-8, AC-9, AC-12, AC-15). Pure: time and
// data come in as inputs. The fixed messages live here so the UI never shows technical details.
import { FORECAST_DAYS, type ForecastDay } from './forecast.schema'
import type { SavedLocation } from './location.schema'

export type ExternalErrorCode = 'timeout' | 'unavailable' | 'invalid_data'
export type SearchErrorCode = 'invalid_input' | 'no_results' | ExternalErrorCode
export type ForecastErrorCode = ExternalErrorCode | 'storage_failed' | 'no_location'

export type Forecast = {
  location: SavedLocation
  /** When the checked answer was there, set by the server, ISO 8601 in UTC (AC-10). */
  fetchedAt: string
  days: ForecastDay[]
}

export type SearchResult = { ok: true; hits: SavedLocation[] } | { ok: false; code: SearchErrorCode; message: string }
export type SaveResult = { ok: true; location: SavedLocation } | { ok: false; code: 'invalid_input' | 'storage_failed' }
export type RemoveResult = { ok: true } | { ok: false; code: 'storage_failed' }
export type ForecastResult = { ok: true; forecast: Forecast } | { ok: false; code: ForecastErrorCode }

export const messages = {
  forecastFailed: 'Die Wetterdaten konnten gerade nicht geladen werden.',
  searchFailed: 'Die Ortssuche ist gerade nicht erreichbar.',
  noResults: 'Kein Ort gefunden. Prüfe die Schreibweise.',
  storageFailed: 'Das hat gerade nicht geklappt. Bitte versuche es erneut.',
} as const

/** Fixed message for a failed search (AC-4, AC-15). invalid_input carries its own field message. */
export function searchErrorMessage(code: Exclude<SearchErrorCode, 'invalid_input'>): string {
  return code === 'no_results' ? messages.noResults : messages.searchFailed
}

/** Fixed message for a failed forecast (AC-12). no_location shows the empty state instead (EC-7). */
export function forecastErrorMessage(code: Exclude<ForecastErrorCode, 'no_location'>): string {
  return code === 'storage_failed' ? messages.storageFailed : messages.forecastFailed
}

/** Exactly three days with the time the server had the checked answer (AC-8, AC-10). */
export function toForecast(location: SavedLocation, days: ForecastDay[], now: Date): Forecast {
  return { location, fetchedAt: now.toISOString(), days: days.slice(0, FORECAST_DAYS) }
}

const RELATIVE = ['Heute', 'Morgen', 'Übermorgen'] as const
const WEEKDAYS = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'] as const

/**
 * "Heute, Mi. 9.12." — from the calendar date at the location, never the browser clock (AC-9).
 * Open-Meteo's first day (timezone=auto) is today at the location.
 */
export function dayLabel(date: string, index: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${RELATIVE[index] ?? ''}, ${weekday} ${d}.${m}.`
}

const oneDecimal = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

export const formatTemperature = (min: number, max: number) =>
  `${oneDecimal.format(min)} bis ${oneDecimal.format(max)} °C`
export const formatPrecipitation = (probability: number, sum: number) =>
  `${whole.format(probability)} % · ${oneDecimal.format(sum)} mm`
export const formatWind = (speed: number) => `bis ${oneDecimal.format(speed)} km/h`

/** "14:32" in the given time zone; the browser passes none and gets its own (AC-10). */
export function formatFetchedTime(fetchedAt: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(fetchedAt))
}

/** "Region, Land" — region only when there is one. */
export function placeDetail(location: Pick<SavedLocation, 'region' | 'country'>): string {
  return location.region ? `${location.region}, ${location.country}` : location.country
}

type HitForLabel = Pick<SavedLocation, 'name' | 'region' | 'country' | 'latitude' | 'longitude'> & { district?: string }

const twoDecimals = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "54,32° N, 11,01° O": rounded to two decimals, no sign, direction letters (EC-9). */
export function formatCoordinates(latitude: number, longitude: number): string {
  const part = (value: number, positive: string, negative: string) => {
    const rounded = Math.round(Math.abs(value) * 100) / 100
    return `${twoDecimals.format(rounded)}° ${rounded === 0 || value > 0 ? positive : negative}`
  }
  return `${part(latitude, 'N', 'S')}, ${part(longitude, 'O', 'W')}`
}

/**
 * One line per hit, "Name — Landkreis, Region, Land" with missing parts left out (AC-2). Lines that
 * occur more than once get the rounded coordinates appended, the others stay as they are (EC-9).
 */
export function hitLabels(hits: readonly HitForLabel[]): string[] {
  const lines = hits.map((hit) => {
    const detail = [hit.district, hit.region, hit.country].filter(Boolean).join(', ')
    return `${hit.name} — ${detail}`
  })
  const count = new Map<string, number>()
  for (const line of lines) count.set(line, (count.get(line) ?? 0) + 1)
  return lines.map((line, i) =>
    count.get(line)! > 1 ? `${line} · ${formatCoordinates(hits[i].latitude, hits[i].longitude)}` : line,
  )
}
