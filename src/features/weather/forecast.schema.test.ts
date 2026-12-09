import { parseForecast, parseGeocoding } from './forecast.schema'

const hit = (patch: Record<string, unknown> = {}) => ({
  id: 1,
  name: 'Berlin',
  admin1: 'Land Berlin',
  country: 'Deutschland',
  latitude: 52.52,
  longitude: 13.41,
  population: 3_000_000,
  ...patch,
})

describe('parseGeocoding (AC-2, AC-13)', () => {
  it('maps hits in order to the place fields', () => {
    const result = parseGeocoding({ results: [hit(), hit({ name: 'Berlin-Mitte', admin1: undefined })] })
    expect(result).toEqual({
      ok: true,
      hits: [
        { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 },
        { name: 'Berlin-Mitte', region: null, country: 'Deutschland', latitude: 52.52, longitude: 13.41 },
      ],
    })
  })

  it('treats a missing results list as no hits', () => {
    expect(parseGeocoding({ generationtime_ms: 0.4 })).toEqual({ ok: true, hits: [] })
  })

  it.each([
    ['no name', { name: undefined }],
    ['no country', { country: undefined }],
    ['latitude null', { latitude: null }],
    ['longitude out of range', { longitude: 200 }],
  ])('skips an incomplete hit (%s) but keeps the others', (_label, patch) => {
    const result = parseGeocoding({ results: [hit(patch), hit({ name: 'Bonn' })] })
    expect(result.ok && result.hits.map((h) => h.name)).toEqual(['Bonn'])
  })

  it('returns at most 10 hits', () => {
    const results = Array.from({ length: 12 }, (_, i) => hit({ name: `Ort ${i}` }))
    const parsed = parseGeocoding({ results })
    expect(parsed.ok && parsed.hits).toHaveLength(10)
  })

  it.each([['null', null], ['text', 'oops'], ['results not a list', { results: 'x' }]])('rejects %s', (_l, raw) => {
    expect(parseGeocoding(raw)).toEqual({ ok: false })
  })
})

function forecast(patch: Record<string, unknown[]> = {}) {
  return {
    latitude: 52.5,
    daily: {
      time: ['2026-12-09', '2026-12-10', '2026-12-11'],
      temperature_2m_min: [-1.2, 0, 2.5],
      temperature_2m_max: [4.1, 5, 6],
      precipitation_probability_max: [10, 0, 100],
      precipitation_sum: [0, 1.4, 12],
      wind_speed_10m_max: [12.3, 0, 40],
      ...patch,
    },
  }
}

const replaceAt = (list: unknown[], index: number, value: unknown) => list.map((v, i) => (i === index ? value : v))

describe('parseForecast (AC-8, AC-13)', () => {
  it('returns exactly three valid days', () => {
    const result = parseForecast(forecast())
    expect(result).toEqual({
      ok: true,
      days: [
        { date: '2026-12-09', temperatureMin: -1.2, temperatureMax: 4.1, precipitationProbability: 10, precipitationSum: 0, windSpeedMax: 12.3 },
        { date: '2026-12-10', temperatureMin: 0, temperatureMax: 5, precipitationProbability: 0, precipitationSum: 1.4, windSpeedMax: 0 },
        { date: '2026-12-11', temperatureMin: 2.5, temperatureMax: 6, precipitationProbability: 100, precipitationSum: 12, windSpeedMax: 40 },
      ],
    })
  })

  it('uses only the first three days when more arrive', () => {
    const base = forecast().daily
    const longer = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, [...v, k === 'time' ? '2026-12-12' : 1]]))
    const result = parseForecast({ daily: longer })
    expect(result.ok && result.days).toHaveLength(3)
  })

  const one = forecast().daily
  it.each([
    ['fewer than three dates', { time: one.time.slice(0, 2) }],
    ['a date gap', { time: ['2026-12-09', '2026-12-11', '2026-12-12'] }],
    ['an invalid date', { time: replaceAt(one.time, 1, '10.12.2026') }],
    ['a missing value', { temperature_2m_min: one.temperature_2m_min.slice(0, 2) }],
    ['a null value', { temperature_2m_max: replaceAt(one.temperature_2m_max, 2, null) }],
    ['a text value', { wind_speed_10m_max: replaceAt(one.wind_speed_10m_max, 0, '12') }],
    ['an infinite value', { precipitation_sum: replaceAt(one.precipitation_sum, 0, Infinity) }],
    ['probability above 100', { precipitation_probability_max: replaceAt(one.precipitation_probability_max, 0, 101) }],
    ['probability below 0', { precipitation_probability_max: replaceAt(one.precipitation_probability_max, 0, -1) }],
    ['negative precipitation', { precipitation_sum: replaceAt(one.precipitation_sum, 1, -0.1) }],
    ['negative wind', { wind_speed_10m_max: replaceAt(one.wind_speed_10m_max, 1, -1) }],
    ['min above max', { temperature_2m_min: replaceAt(one.temperature_2m_min, 0, 5) }],
    ['implausible temperature', { temperature_2m_max: replaceAt(one.temperature_2m_max, 0, 75) }],
    ['implausible wind', { wind_speed_10m_max: replaceAt(one.wind_speed_10m_max, 0, 600) }],
  ])('rejects the whole forecast for %s', (_label, patch) => {
    expect(parseForecast(forecast(patch as Record<string, unknown[]>))).toEqual({ ok: false })
  })

  it.each([['no daily', { latitude: 1 }], ['null', null], ['daily without a series', { daily: { time: one.time } }]])(
    'rejects %s',
    (_l, raw) => {
      expect(parseForecast(raw)).toEqual({ ok: false })
    },
  )
})
