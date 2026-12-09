export {}

vi.mock('server-only', () => ({}))

const getForecastForUser = vi.fn()
const getThresholds = vi.fn()
const saveCheck = vi.fn()
const getLastCheckSummary = vi.fn()
vi.mock('@/features/weather/forecast.server', () => ({ getForecastForUser: (...a: unknown[]) => getForecastForUser(...a) }))
vi.mock('./thresholds.data', () => ({ getThresholds: (...a: unknown[]) => getThresholds(...a) }))
vi.mock('./checks.data', () => ({
  saveCheck: (...a: unknown[]) => saveCheck(...a),
  getLastCheckSummary: (...a: unknown[]) => getLastCheckSummary(...a),
}))

const { getForecastWithRating } = await import('./rating.server')
const { THRESHOLD_DEFAULTS } = await import('./thresholds.schema')
const { rateForecast } = await import('./rating.rules')

const USER = '11111111-1111-1111-1111-111111111111'
const NOW = new Date('2026-12-09T07:45:00.000Z')
const now = () => NOW
const location = { name: 'Neukirchen', region: 'Schleswig-Holstein', country: 'Deutschland', latitude: 54.3, longitude: 11.0 }
const day = (date: string, windSpeedMax: number) => ({
  date,
  temperatureMin: 3,
  temperatureMax: 8,
  precipitationProbability: 20,
  precipitationSum: 0.4,
  windSpeedMax,
})
const days = [day('2026-12-09', 12), day('2026-12-10', 35), day('2026-12-11', 55)]
const okForecast = { ok: true, forecast: { location, fetchedAt: NOW.toISOString(), days } }
const summary = { checkedAt: '2026-12-08T17:00:00.000Z', name: 'Neukirchen' }

beforeEach(() => {
  vi.clearAllMocks()
  getForecastForUser.mockResolvedValue(okForecast)
  getThresholds.mockResolvedValue({ ok: true, thresholds: THRESHOLD_DEFAULTS })
  saveCheck.mockResolvedValue({ ok: true })
  getLastCheckSummary.mockResolvedValue({ ok: true, summary })
})

describe('getForecastWithRating — rated forecast (AC-8, AC-15)', () => {
  it('stores exactly the rating it returns, with the server time and no coordinates', async () => {
    const result = await getForecastWithRating(USER, now)
    expect(getForecastForUser).toHaveBeenCalledWith(USER, now)
    const expected = rateForecast(days, THRESHOLD_DEFAULTS)
    expect(result.rating).toEqual({ status: 'ok', days: expected, checkedAt: NOW.toISOString(), saved: true })
    expect(result).toMatchObject(okForecast)

    expect(saveCheck).toHaveBeenCalledTimes(1)
    const [userId, check] = saveCheck.mock.calls[0]
    expect(userId).toBe(USER)
    expect(check).toEqual({
      checkedAt: NOW.toISOString(),
      location: { name: 'Neukirchen', region: 'Schleswig-Holstein', country: 'Deutschland' },
      days: expected,
      thresholds: THRESHOLD_DEFAULTS,
    })
    expect(result.rating.status === 'ok' && result.rating.days).toBe(check.days)
    expect(JSON.stringify(check)).not.toMatch(/latitude|longitude/)
  })

  it('still shows the rating when storing the check fails, and says so', async () => {
    saveCheck.mockResolvedValue({ ok: false, code: 'storage_failed' })
    const result = await getForecastWithRating(USER, now)
    expect(result.rating).toMatchObject({ status: 'ok', saved: false })
  })
})

describe('getForecastWithRating — no rating (AC-1, AC-9, AC-10, EC-5, EC-8, EC-9)', () => {
  it('without saved limits: no rating, nothing stored, never the suggested values', async () => {
    getThresholds.mockResolvedValue({ ok: true, thresholds: null })
    const result = await getForecastWithRating(USER, now)
    expect(result.rating).toEqual({ status: 'no_thresholds' })
    expect(saveCheck).not.toHaveBeenCalled()
  })

  it('when reading the limits fails: unavailable without a hint, nothing stored', async () => {
    getThresholds.mockResolvedValue({ ok: false, code: 'storage_failed' })
    const result = await getForecastWithRating(USER, now)
    expect(result.rating).toEqual({ status: 'unavailable', summary: null })
    expect(saveCheck).not.toHaveBeenCalled()
  })

  it.each(['timeout', 'unavailable', 'invalid_data', 'storage_failed'])('forecast error %s: nothing stored, hint about the last check', async (code) => {
    getForecastForUser.mockResolvedValue({ ok: false, code })
    const result = await getForecastWithRating(USER, now)
    expect(result).toEqual({ ok: false, code, rating: { status: 'unavailable', summary } })
    expect(getThresholds).not.toHaveBeenCalled()
    expect(saveCheck).not.toHaveBeenCalled()
  })

  it('forecast error without a readable last check: no hint', async () => {
    getForecastForUser.mockResolvedValue({ ok: false, code: 'timeout' })
    getLastCheckSummary.mockResolvedValue({ ok: false, code: 'storage_failed' })
    expect((await getForecastWithRating(USER, now)).rating).toEqual({ status: 'unavailable', summary: null })
  })

  it('no saved place: neither rating nor a hint about an old check', async () => {
    getForecastForUser.mockResolvedValue({ ok: false, code: 'no_location' })
    const result = await getForecastWithRating(USER, now)
    expect(result).toEqual({ ok: false, code: 'no_location', rating: { status: 'unavailable', summary: null } })
    expect(getLastCheckSummary).not.toHaveBeenCalled()
    expect(saveCheck).not.toHaveBeenCalled()
  })
})
