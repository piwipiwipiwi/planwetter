// PROJ-2: the only place that calls Open-Meteo (ADR-003). Server-only, no key, no cache, no
// forwarded headers, gives up after 10 seconds (AC-12, AC-15, AC-20). Sends exactly the
// parameters in design.md → "Anfragen an Open-Meteo". Expected failures return a code, never throw.
// One log line per failure with service and code only — never the search term or coordinates.
import 'server-only'
import { parseForecast, parseGeocoding, type ForecastDay } from './forecast.schema'
import type { SavedLocation } from './location.schema'
import type { ExternalErrorCode } from './forecast.rules'

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const TIMEOUT_MS = 10_000
const DAILY = [
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'precipitation_sum',
  'wind_speed_10m_max',
].join(',')

type Service = 'geocoding' | 'forecast'
type Failure<C> = { ok: false; code: C }

function fail(service: Service, code: ExternalErrorCode): Failure<ExternalErrorCode> {
  console.error('weather.openmeteo', service, code)
  return { ok: false, code }
}

async function getJson(service: Service, url: URL): Promise<{ ok: true; json: unknown } | Failure<ExternalErrorCode>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { accept: 'application/json' },
    })
    if (!response.ok) return fail(service, 'unavailable') // includes 429 (EC-4)
    try {
      return { ok: true, json: await response.json() }
    } catch {
      if (controller.signal.aborted) return fail(service, 'timeout')
      return fail(service, 'invalid_data')
    }
  } catch {
    return fail(service, controller.signal.aborted ? 'timeout' : 'unavailable')
  } finally {
    clearTimeout(timer)
  }
}

/** Up to 10 places for an already checked search term (AC-2, AC-4, EC-8). */
export async function searchPlaces(
  query: string,
): Promise<{ ok: true; hits: SavedLocation[] } | Failure<ExternalErrorCode | 'no_results'>> {
  const url = new URL(GEOCODING_URL)
  url.searchParams.set('name', query)
  url.searchParams.set('count', '10')
  url.searchParams.set('language', 'de')
  url.searchParams.set('format', 'json')

  const result = await getJson('geocoding', url)
  if (!result.ok) return result
  const parsed = parseGeocoding(result.json)
  if (!parsed.ok) return fail('geocoding', 'invalid_data')
  if (parsed.hits.length === 0) return { ok: false, code: 'no_results' }
  return { ok: true, hits: parsed.hits }
}

/** Three checked days for the given coordinates, day boundaries at the location (AC-8, AC-9, AC-13). */
export async function fetchDailyForecast(
  latitude: number,
  longitude: number,
): Promise<{ ok: true; days: ForecastDay[] } | Failure<ExternalErrorCode>> {
  const url = new URL(FORECAST_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('daily', DAILY)
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '3')
  url.searchParams.set('temperature_unit', 'celsius')
  url.searchParams.set('wind_speed_unit', 'kmh')
  url.searchParams.set('precipitation_unit', 'mm')

  const result = await getJson('forecast', url)
  if (!result.ok) return result
  const parsed = parseForecast(result.json)
  if (!parsed.ok) return fail('forecast', 'invalid_data')
  return { ok: true, days: parsed.days }
}
