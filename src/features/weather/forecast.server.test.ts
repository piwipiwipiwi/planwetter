export {}

vi.mock('server-only', () => ({}))

const getSavedLocation = vi.fn()
const fetchDailyForecast = vi.fn()
vi.mock('./location.data', () => ({ getSavedLocation: (...a: unknown[]) => getSavedLocation(...a) }))
vi.mock('./openmeteo.integration', () => ({ fetchDailyForecast: (...a: unknown[]) => fetchDailyForecast(...a) }))

const { getForecastForUser } = await import('./forecast.server')

const USER = '11111111-1111-1111-1111-111111111111'
const berlin = { name: 'Berlin', region: null, country: 'Deutschland', latitude: 52.52, longitude: 13.41 }
const days = ['2026-12-09', '2026-12-10', '2026-12-11'].map((date) => ({
  date,
  temperatureMin: 1,
  temperatureMax: 2,
  precipitationProbability: 3,
  precipitationSum: 4,
  windSpeedMax: 5,
}))
const now = () => new Date('2026-12-09T13:32:00Z')

beforeEach(() => vi.clearAllMocks())

describe('getForecastForUser', () => {
  it('AC-7: fetches for the coordinates stored in the database and stamps the server time', async () => {
    getSavedLocation.mockResolvedValue({ ok: true, location: berlin })
    fetchDailyForecast.mockResolvedValue({ ok: true, days })
    await expect(getForecastForUser(USER, now)).resolves.toEqual({
      ok: true,
      forecast: { location: berlin, fetchedAt: '2026-12-09T13:32:00.000Z', days },
    })
    expect(getSavedLocation).toHaveBeenCalledWith(USER)
    expect(fetchDailyForecast).toHaveBeenCalledWith(52.52, 13.41)
  })

  it('EC-7: no saved place → no_location, no call to Open-Meteo', async () => {
    getSavedLocation.mockResolvedValue({ ok: true, location: null })
    await expect(getForecastForUser(USER, now)).resolves.toEqual({ ok: false, code: 'no_location' })
    expect(fetchDailyForecast).not.toHaveBeenCalled()
  })

  it('database error → storage_failed, no call to Open-Meteo', async () => {
    getSavedLocation.mockResolvedValue({ ok: false, code: 'storage_failed' })
    await expect(getForecastForUser(USER, now)).resolves.toEqual({ ok: false, code: 'storage_failed' })
    expect(fetchDailyForecast).not.toHaveBeenCalled()
  })

  it.each(['timeout', 'unavailable', 'invalid_data'])('AC-12, AC-13: passes on %s without values', async (code) => {
    getSavedLocation.mockResolvedValue({ ok: true, location: berlin })
    fetchDailyForecast.mockResolvedValue({ ok: false, code })
    await expect(getForecastForUser(USER, now)).resolves.toEqual({ ok: false, code })
  })
})
