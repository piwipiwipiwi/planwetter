// PROJ-2 checks for Open-Meteo's answers (AC-2, AC-8, AC-13). Pure: Zod and the location schema.
// Geocoding: an incomplete hit is skipped, not the whole list. Forecast: all or nothing.
import { z } from 'zod'
import { locationSchema, type SavedLocation } from './location.schema'

export const MAX_HITS = 10
export const FORECAST_DAYS = 3

const geocodingResponseSchema = z.object({ results: z.array(z.unknown()).optional() })

// Open-Meteo calls the region "admin1"; everything else is checked by the place schema.
const rawHitSchema = z.looseObject({
  admin1: z.unknown().optional(),
  admin2: z.unknown().optional(),
  admin3: z.unknown().optional(),
  country_code: z.unknown().optional(),
})

export const DISTRICT_MAX = 200

/** A search hit: a place plus its district, shown in the list only and never stored (AC-2, AC-21). */
export type SearchHit = SavedLocation & { district?: string }

type RawHit = z.output<typeof rawHitSchema>

/**
 * The district below the region: in Germany GeoNames keeps the Landkreis in admin3 (admin2 is the
 * Regierungsbezirk or empty), elsewhere admin2 is the comparable level. Dropped when it says nothing new.
 */
function districtOf(raw: RawHit, place: SavedLocation): string | undefined {
  const value = raw.country_code === 'DE' ? raw.admin3 : raw.admin2
  if (typeof value !== 'string') return undefined
  const district = value.trim()
  if (!district || district.length > DISTRICT_MAX) return undefined
  const same = (other: string | null) => other !== null && other.toLocaleLowerCase('de') === district.toLocaleLowerCase('de')
  if (same(place.name) || same(place.region)) return undefined
  return district
}

function toHit(item: unknown): SearchHit | null {
  const raw = rawHitSchema.safeParse(item)
  if (!raw.success) return null
  const place = locationSchema.safeParse({ ...raw.data, region: raw.data.admin1 })
  if (!place.success) return null
  const district = districtOf(raw.data, place.data)
  return district ? { ...place.data, district } : place.data
}

export type GeocodingParse = { ok: true; hits: SearchHit[] } | { ok: false }

/** Valid hits in Open-Meteo's order, at most 10. A missing list means no hits. */
export function parseGeocoding(raw: unknown): GeocodingParse {
  const parsed = geocodingResponseSchema.safeParse(raw)
  if (!parsed.success) return { ok: false }
  const hits: SearchHit[] = []
  for (const item of parsed.data.results ?? []) {
    const hit = toHit(item)
    if (hit) hits.push(hit)
    if (hits.length === MAX_HITS) break
  }
  return { ok: true, hits }
}

export type ForecastDay = {
  /** Calendar date at the location, YYYY-MM-DD (AC-9). */
  date: string
  temperatureMin: number
  temperatureMax: number
  precipitationProbability: number
  precipitationSum: number
  windSpeedMax: number
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const series = z.array(z.unknown())

const forecastResponseSchema = z.object({
  daily: z.object({
    time: z.array(isoDate),
    temperature_2m_min: series,
    temperature_2m_max: series,
    precipitation_probability_max: series,
    precipitation_sum: series,
    wind_speed_10m_max: series,
  }),
})

// Finite numbers only (no null, no text) plus plausibility bounds against broken data.
const daySchema = z
  .object({
    date: isoDate,
    temperatureMin: z.number().min(-90).max(60),
    temperatureMax: z.number().min(-90).max(60),
    precipitationProbability: z.number().min(0).max(100),
    precipitationSum: z.number().min(0).max(2000),
    windSpeedMax: z.number().min(0).max(500),
  })
  .refine((day) => day.temperatureMin <= day.temperatureMax)

function dayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

export type ForecastParse = { ok: true; days: ForecastDay[] } | { ok: false }

/** The first three days, or nothing if any of their 15 values is missing or invalid (AC-13). */
export function parseForecast(raw: unknown): ForecastParse {
  const parsed = forecastResponseSchema.safeParse(raw)
  if (!parsed.success) return { ok: false }
  const daily = parsed.data.daily
  if (daily.time.length < FORECAST_DAYS) return { ok: false }

  const days: ForecastDay[] = []
  for (let i = 0; i < FORECAST_DAYS; i++) {
    const day = daySchema.safeParse({
      date: daily.time[i],
      temperatureMin: daily.temperature_2m_min[i],
      temperatureMax: daily.temperature_2m_max[i],
      precipitationProbability: daily.precipitation_probability_max[i],
      precipitationSum: daily.precipitation_sum[i],
      windSpeedMax: daily.wind_speed_10m_max[i],
    })
    if (!day.success) return { ok: false }
    if (i > 0 && dayNumber(day.data.date) !== dayNumber(days[i - 1].date) + 1) return { ok: false }
    days.push(day.data)
  }
  return { ok: true, days }
}
