export {}

const requireUser = vi.fn()
vi.mock('@/features/auth/session', () => ({ requireUser: () => requireUser() }))

const searchPlaces = vi.fn()
const saveLocation = vi.fn()
const deleteLocation = vi.fn()
const getForecastForUser = vi.fn()
vi.mock('./openmeteo.integration', () => ({ searchPlaces: (...a: unknown[]) => searchPlaces(...a) }))
vi.mock('./location.data', () => ({
  saveLocation: (...a: unknown[]) => saveLocation(...a),
  deleteLocation: (...a: unknown[]) => deleteLocation(...a),
}))
vi.mock('./forecast.server', () => ({ getForecastForUser: (...a: unknown[]) => getForecastForUser(...a) }))

const { loadForecast, removeLocation, saveSelectedLocation, searchLocations } = await import('./weather.actions')

const USER = { id: '11111111-1111-1111-1111-111111111111' }
const OTHER = '22222222-2222-2222-2222-222222222222'
const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }

beforeEach(() => {
  vi.clearAllMocks()
  requireUser.mockResolvedValue(USER)
})

describe('AC-18: every action refuses a missing session before doing anything', () => {
  const redirect = new Error('NEXT_REDIRECT /login')
  it.each([
    ['searchLocations', () => searchLocations('Berlin')],
    ['saveSelectedLocation', () => saveSelectedLocation(berlin)],
    ['removeLocation', () => removeLocation()],
    ['loadForecast', () => loadForecast()],
  ])('%s', async (_name, call) => {
    requireUser.mockRejectedValue(redirect)
    await expect(call()).rejects.toBe(redirect)
    for (const fn of [searchPlaces, saveLocation, deleteLocation, getForecastForUser]) expect(fn).not.toHaveBeenCalled()
  })
})

describe('searchLocations (AC-2, AC-3, AC-4, AC-15)', () => {
  it('searches with the trimmed term and returns the hits', async () => {
    searchPlaces.mockResolvedValue({ ok: true, hits: [berlin] })
    await expect(searchLocations('  Berlin ')).resolves.toEqual({ ok: true, hits: [berlin] })
    expect(searchPlaces).toHaveBeenCalledWith('Berlin')
  })

  it.each([
    ['a', 'Bitte gib mindestens 2 Zeichen ein.'],
    ['x'.repeat(101), 'Bitte gib höchstens 100 Zeichen ein.'],
    [{ query: 'Berlin' }, 'Bitte gib mindestens 2 Zeichen ein.'],
  ])('rejects %j with invalid_input and asks Open-Meteo nothing', async (input, message) => {
    await expect(searchLocations(input)).resolves.toEqual({ ok: false, code: 'invalid_input', message })
    expect(searchPlaces).not.toHaveBeenCalled()
  })

  it('maps no_results and outages to the fixed messages', async () => {
    searchPlaces.mockResolvedValueOnce({ ok: false, code: 'no_results' })
    await expect(searchLocations('Xyzzy')).resolves.toEqual({
      ok: false,
      code: 'no_results',
      message: 'Kein Ort gefunden. Prüfe die Schreibweise.',
    })
    searchPlaces.mockResolvedValueOnce({ ok: false, code: 'timeout' })
    await expect(searchLocations('Ulm')).resolves.toEqual({
      ok: false,
      code: 'timeout',
      message: 'Die Ortssuche ist gerade nicht erreichbar.',
    })
  })
})

describe('saveSelectedLocation (AC-5, AC-21, EC-6)', () => {
  it('saves for the session user only, whatever the input claims', async () => {
    saveLocation.mockResolvedValue({ ok: true, location: berlin })
    await expect(saveSelectedLocation({ ...berlin, user_id: OTHER, userId: OTHER })).resolves.toEqual({
      ok: true,
      location: berlin,
    })
    expect(saveLocation).toHaveBeenCalledWith(USER.id, berlin)
  })

  it.each([
    ['latitude out of range', { ...berlin, latitude: 91 }],
    ['missing country', { ...berlin, country: undefined }],
    ['not an object', 'Berlin'],
  ])('rejects %s with invalid_input', async (_l, input) => {
    await expect(saveSelectedLocation(input)).resolves.toEqual({ ok: false, code: 'invalid_input' })
    expect(saveLocation).not.toHaveBeenCalled()
  })

  it('passes on storage_failed', async () => {
    saveLocation.mockResolvedValue({ ok: false, code: 'storage_failed' })
    await expect(saveSelectedLocation(berlin)).resolves.toEqual({ ok: false, code: 'storage_failed' })
  })
})

describe('removeLocation (AC-6)', () => {
  it('removes the session user’s place', async () => {
    deleteLocation.mockResolvedValue({ ok: true })
    await expect(removeLocation()).resolves.toEqual({ ok: true })
    expect(deleteLocation).toHaveBeenCalledWith(USER.id)
  })
})

describe('loadForecast (AC-7, AC-11, EC-7)', () => {
  it('loads for the session user; takes no coordinates from the browser', async () => {
    getForecastForUser.mockResolvedValue({ ok: false, code: 'no_location' })
    await expect(loadForecast()).resolves.toEqual({ ok: false, code: 'no_location' })
    expect(getForecastForUser).toHaveBeenCalledWith(USER.id)
    expect(loadForecast.length).toBe(0)
  })
})
