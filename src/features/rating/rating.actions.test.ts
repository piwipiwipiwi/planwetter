export {}

const requireUser = vi.fn()
vi.mock('@/features/auth/session', () => ({ requireUser: () => requireUser() }))

const getForecastWithRating = vi.fn()
const saveThresholds = vi.fn()
vi.mock('./rating.server', () => ({ getForecastWithRating: (...a: unknown[]) => getForecastWithRating(...a) }))
vi.mock('./thresholds.data', () => ({ saveThresholds: (...a: unknown[]) => saveThresholds(...a) }))

const { loadForecastWithRating, saveThresholdsAction } = await import('./rating.actions')
const { THRESHOLD_DEFAULTS, toFormValues, thresholdMessages } = await import('./thresholds.schema')

const USER = { id: '11111111-1111-1111-1111-111111111111' }
const OTHER = '22222222-2222-2222-2222-222222222222'
const form = () => toFormValues(THRESHOLD_DEFAULTS)

beforeEach(() => {
  vi.clearAllMocks()
  requireUser.mockResolvedValue(USER)
})

describe('every action refuses a missing session before doing anything', () => {
  const redirect = new Error('NEXT_REDIRECT /login')
  it.each([
    ['loadForecastWithRating', () => loadForecastWithRating()],
    ['saveThresholdsAction', () => saveThresholdsAction(form())],
  ])('%s', async (_name, call) => {
    requireUser.mockRejectedValue(redirect)
    await expect(call()).rejects.toBe(redirect)
    expect(getForecastWithRating).not.toHaveBeenCalled()
    expect(saveThresholds).not.toHaveBeenCalled()
  })
})

describe('loadForecastWithRating', () => {
  it('rates for the session user only', async () => {
    getForecastWithRating.mockResolvedValue({ ok: false, code: 'no_location', rating: { status: 'unavailable', summary: null } })
    await loadForecastWithRating()
    expect(getForecastWithRating).toHaveBeenCalledWith(USER.id)
  })
})

describe('saveThresholdsAction (AC-2, AC-3)', () => {
  it('stores valid input as numbers for the session user, ignoring a smuggled user id', async () => {
    saveThresholds.mockResolvedValue({ ok: true, thresholds: THRESHOLD_DEFAULTS })
    const result = await saveThresholdsAction({ ...form(), user_id: OTHER, userId: OTHER })
    expect(result).toEqual({ ok: true, thresholds: THRESHOLD_DEFAULTS })
    expect(saveThresholds).toHaveBeenCalledWith(USER.id, THRESHOLD_DEFAULTS)
  })

  it('rejects invalid input with field messages and stores nothing', async () => {
    expect(await saveThresholdsAction({ ...form(), maxTempYellow: 'heiß', precipProbRed: '' })).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { maxTempYellow: thresholdMessages.notANumber, precipProbRed: thresholdMessages.required },
    })
    expect(await saveThresholdsAction({ ...form(), windRed: '20' })).toEqual({
      ok: false,
      code: 'invalid_input',
      fieldErrors: { windRed: thresholdMessages.redHigher },
    })
    expect(saveThresholds).not.toHaveBeenCalled()
  })

  it('rejects non-object input', async () => {
    expect(await saveThresholdsAction('x')).toMatchObject({ ok: false, code: 'invalid_input' })
    expect(saveThresholds).not.toHaveBeenCalled()
  })

  it('passes a storage failure through', async () => {
    saveThresholds.mockResolvedValue({ ok: false, code: 'storage_failed' })
    expect(await saveThresholdsAction(form())).toEqual({ ok: false, code: 'storage_failed' })
  })
})
