export {}

vi.mock('server-only', () => ({}))

const { fetchDailyForecast, searchPlaces } = await import('./openmeteo.integration')

const fetchMock = vi.fn()
let errorLog: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const hit = { name: 'Frankfurt (Oder)', admin1: 'Brandenburg', country: 'Deutschland', latitude: 52.34, longitude: 14.55 }
const daily = {
  daily: {
    time: ['2026-12-09', '2026-12-10', '2026-12-11'],
    temperature_2m_min: [1, 2, 3],
    temperature_2m_max: [4, 5, 6],
    precipitation_probability_max: [0, 50, 100],
    precipitation_sum: [0, 1, 2],
    wind_speed_10m_max: [5, 10, 15],
  },
}

function requestedUrl(): URL {
  return new URL(fetchMock.mock.calls[0][0] as URL)
}

/** A fetch that never answers until its signal aborts. */
function hangingFetch() {
  fetchMock.mockImplementation(
    (_url: URL, init: RequestInit) =>
      new Promise((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }),
  )
}

describe('searchPlaces (AC-2, AC-4, AC-15, AC-20, EC-8)', () => {
  it('sends exactly the allowed parameters, encoded, without cache or forwarded headers', async () => {
    fetchMock.mockResolvedValue(json({ results: [hit] }))
    await searchPlaces("L'Aquila & Bad Tölz")
    const url = requestedUrl()
    expect(url.origin + url.pathname).toBe('https://geocoding-api.open-meteo.com/v1/search')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: "L'Aquila & Bad Tölz",
      count: '10',
      language: 'de',
      format: 'json',
    })
    expect(url.search).not.toContain('&Bad') // the ampersand is encoded, not a new parameter
    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(init.cache).toBe('no-store')
    expect(init.headers).toEqual({ accept: 'application/json' })
  })

  it('returns the checked hits', async () => {
    fetchMock.mockResolvedValue(json({ results: [hit] }))
    await expect(searchPlaces('Frankfurt')).resolves.toEqual({
      ok: true,
      hits: [{ name: 'Frankfurt (Oder)', region: 'Brandenburg', country: 'Deutschland', latitude: 52.34, longitude: 14.55 }],
    })
  })

  it('returns no_results for a missing list or only incomplete hits, without logging', async () => {
    fetchMock.mockResolvedValueOnce(json({ generationtime_ms: 1 }))
    await expect(searchPlaces('Xyzzy')).resolves.toEqual({ ok: false, code: 'no_results' })
    fetchMock.mockResolvedValueOnce(json({ results: [{ name: 'Nur Name' }] }))
    await expect(searchPlaces('Xyzzy')).resolves.toEqual({ ok: false, code: 'no_results' })
    expect(errorLog).not.toHaveBeenCalled()
  })

  it('returns unavailable for status 429 and 500 (EC-4)', async () => {
    fetchMock.mockResolvedValueOnce(json({ reason: 'limit' }, 429))
    await expect(searchPlaces('Ulm')).resolves.toEqual({ ok: false, code: 'unavailable' })
    fetchMock.mockResolvedValueOnce(json({}, 500))
    await expect(searchPlaces('Ulm')).resolves.toEqual({ ok: false, code: 'unavailable' })
  })

  it('returns unavailable when the network fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    await expect(searchPlaces('Ulm')).resolves.toEqual({ ok: false, code: 'unavailable' })
  })

  it('returns invalid_data for a body that is not JSON or not an object', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }))
    await expect(searchPlaces('Ulm')).resolves.toEqual({ ok: false, code: 'invalid_data' })
    fetchMock.mockResolvedValueOnce(json(null))
    await expect(searchPlaces('Ulm')).resolves.toEqual({ ok: false, code: 'invalid_data' })
  })

  it('gives up with timeout after exactly 10 seconds', async () => {
    vi.useFakeTimers()
    hangingFetch()
    let settled: unknown = 'pending'
    void searchPlaces('Ulm').then((r) => (settled = r))
    await vi.advanceTimersByTimeAsync(9_999)
    expect(settled).toBe('pending')
    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toEqual({ ok: false, code: 'timeout' })
  })

  it('logs service and code only, never the search term', async () => {
    fetchMock.mockResolvedValue(json({}, 503))
    await searchPlaces('Geheimort')
    expect(errorLog).toHaveBeenCalledTimes(1)
    expect(errorLog).toHaveBeenCalledWith('weather.openmeteo', 'geocoding', 'unavailable')
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain('Geheimort')
  })
})

describe('fetchDailyForecast (AC-8, AC-9, AC-12, AC-13, AC-20)', () => {
  it('sends exactly the allowed parameters', async () => {
    fetchMock.mockResolvedValue(json(daily))
    await fetchDailyForecast(52.52, 13.41)
    const url = requestedUrl()
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: '52.52',
      longitude: '13.41',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
      timezone: 'auto',
      forecast_days: '3',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm',
    })
    expect((fetchMock.mock.calls[0][1] as RequestInit).cache).toBe('no-store')
  })

  it('returns three checked days', async () => {
    fetchMock.mockResolvedValue(json(daily))
    const result = await fetchDailyForecast(52.52, 13.41)
    expect(result.ok && result.days.map((d) => d.date)).toEqual(['2026-12-09', '2026-12-10', '2026-12-11'])
  })

  it('returns invalid_data when one value is missing, and logs no coordinates', async () => {
    const broken = structuredClone(daily)
    broken.daily.wind_speed_10m_max[2] = null as unknown as number
    fetchMock.mockResolvedValue(json(broken))
    await expect(fetchDailyForecast(52.52, 13.41)).resolves.toEqual({ ok: false, code: 'invalid_data' })
    expect(errorLog).toHaveBeenCalledWith('weather.openmeteo', 'forecast', 'invalid_data')
    expect(JSON.stringify(errorLog.mock.calls)).not.toContain('52.52')
  })

  it('returns unavailable on 429', async () => {
    fetchMock.mockResolvedValue(json({ error: true }, 429))
    await expect(fetchDailyForecast(1, 2)).resolves.toEqual({ ok: false, code: 'unavailable' })
  })

  it('gives up with timeout after 10 seconds', async () => {
    vi.useFakeTimers()
    hangingFetch()
    const pending = fetchDailyForecast(1, 2)
    await vi.advanceTimersByTimeAsync(10_000)
    await expect(pending).resolves.toEqual({ ok: false, code: 'timeout' })
  })
})
