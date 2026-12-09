import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const ratingActions = { saveThresholdsAction: vi.fn(), loadForecastWithRating: vi.fn() }
vi.mock('../rating.actions', () => ({
  saveThresholdsAction: (...a: unknown[]) => ratingActions.saveThresholdsAction(...a),
  loadForecastWithRating: (...a: unknown[]) => ratingActions.loadForecastWithRating(...a),
}))
const weatherActions = { searchLocations: vi.fn(), saveSelectedLocation: vi.fn(), removeLocation: vi.fn(), loadForecast: vi.fn() }
vi.mock('@/features/weather/weather.actions', () => ({
  searchLocations: (...a: unknown[]) => weatherActions.searchLocations(...a),
  saveSelectedLocation: (...a: unknown[]) => weatherActions.saveSelectedLocation(...a),
  removeLocation: (...a: unknown[]) => weatherActions.removeLocation(...a),
  loadForecast: (...a: unknown[]) => weatherActions.loadForecast(...a),
}))
const toast = Object.assign(vi.fn(), { error: vi.fn() })
vi.mock('sonner', () => ({ toast }))

const { RatingCard, cardMessages } = await import('./RatingCard')
const { DashboardWeather } = await import('./DashboardWeather')
const { THRESHOLD_DEFAULTS } = await import('../thresholds.schema')
const { rateForecast } = await import('../rating.rules')

const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }
const day = (date: string, windSpeedMax: number) => ({
  date, temperatureMin: 3, temperatureMax: 8, precipitationProbability: 10, precipitationSum: 0, windSpeedMax,
})
const days = [day('2026-12-09', 10), day('2026-12-10', 35), day('2026-12-11', 55)]
const rated = (saved = true) => ({
  ok: true as const,
  forecast: { location: berlin, fetchedAt: '2026-12-09T07:45:00.000Z', days },
  rating: { status: 'ok' as const, days: rateForecast(days, THRESHOLD_DEFAULTS), checkedAt: '2026-12-09T07:45:00.000Z', saved },
})
const failed = (summary: { checkedAt: string; name: string } | null) => ({
  ok: false as const,
  code: 'timeout' as const,
  rating: { status: 'unavailable' as const, summary },
})
const summary = { checkedAt: '2026-12-08T16:30:00.000Z', name: 'Neukirchen' }
const withLimits = { ok: true as const, thresholds: THRESHOLD_DEFAULTS }
const noLimits = { ok: true as const, thresholds: null }
const ratingList = () => screen.queryByRole('list', { name: 'Bewertung für drei Tage' })
const editButton = () => screen.queryByRole('button', { name: 'Grenzwerte bearbeiten' })
function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}
const TZ = 'Europe/Berlin'

beforeEach(() => vi.clearAllMocks())

describe('RatingCard — states', () => {
  it('AC-1, EC-8: no saved limits → sentence and the form with suggestions, no rating, no edit button', () => {
    render(<RatingCard initial={noLimits} report={{ kind: 'ok', result: { ...rated(), rating: { status: 'no_thresholds' } } }} onThresholdsSaved={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Deine Bewertung' })).toBeInTheDocument()
    expect(screen.getByText(cardMessages.noThresholds)).toBeInTheDocument()
    expect((screen.getByLabelText('Höchsttemperatur: beachtenswert ab … °C') as HTMLInputElement).value).toBe('28')
    expect(ratingList()).not.toBeInTheDocument()
    expect(editButton()).not.toBeInTheDocument()
  })

  it('AC-10: limits but no place → sentence, no rating, limits stay editable', () => {
    render(<RatingCard initial={withLimits} report={{ kind: 'idle' }} onThresholdsSaved={vi.fn()} />)
    expect(screen.getByText(cardMessages.noLocation)).toBeInTheDocument()
    expect(ratingList()).not.toBeInTheDocument()
    expect(editButton()).toBeInTheDocument()
  })

  it('AC-11: loading → three skeleton rows', () => {
    render(<RatingCard initial={withLimits} report={{ kind: 'loading' }} onThresholdsSaved={vi.fn()} />)
    expect(screen.getAllByTestId('rating-skeleton-day')).toHaveLength(3)
  })

  it('AC-8: rated → three days with the check time', () => {
    render(<RatingCard initial={withLimits} report={{ kind: 'ok', result: rated() }} onThresholdsSaved={vi.fn()} timeZone={TZ} />)
    expect(ratingList()).toBeInTheDocument()
    expect(screen.getByText('Geprüft am Mi. 9.12. um 08:45')).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('a rating whose check was not stored is shown with a toast', () => {
    render(<RatingCard initial={withLimits} report={{ kind: 'ok', result: rated(false) }} onThresholdsSaved={vi.fn()} />)
    expect(ratingList()).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledWith(cardMessages.checkNotSaved)
  })

  it('AC-9: forecast error → no colour, only the colourless hint about the last check', () => {
    const { rerender } = render(<RatingCard initial={withLimits} report={{ kind: 'error', result: failed(summary) }} onThresholdsSaved={vi.fn()} timeZone={TZ} />)
    expect(screen.getByText('Keine aktuelle Bewertung möglich. Letzte Prüfung: Di. 8.12. um 17:30 für Neukirchen')).toBeInTheDocument()
    expect(screen.queryByText(/^(Grün|Gelb|Rot)$/)).not.toBeInTheDocument()
    rerender(<RatingCard initial={withLimits} report={{ kind: 'error', result: failed(null) }} onThresholdsSaved={vi.fn()} timeZone={TZ} />)
    expect(screen.getByText(cardMessages.noRating)).toBeInTheDocument()
    expect(screen.queryByText(/Letzte Prüfung/)).not.toBeInTheDocument()
  })

  it('AC-11, EC-6: rated, then error or no place → the old traffic light is gone', () => {
    const { rerender } = render(<RatingCard initial={withLimits} report={{ kind: 'ok', result: rated() }} onThresholdsSaved={vi.fn()} />)
    expect(ratingList()).toBeInTheDocument()
    rerender(<RatingCard initial={withLimits} report={{ kind: 'error', result: failed(summary) }} onThresholdsSaved={vi.fn()} />)
    expect(ratingList()).not.toBeInTheDocument()
    rerender(<RatingCard initial={withLimits} report={{ kind: 'ok', result: rated() }} onThresholdsSaved={vi.fn()} />)
    rerender(<RatingCard initial={withLimits} report={{ kind: 'idle' }} onThresholdsSaved={vi.fn()} />)
    expect(ratingList()).not.toBeInTheDocument()
    expect(screen.getByText(cardMessages.noLocation)).toBeInTheDocument()
  })

  it('a failed read of the limits is not mistaken for „no limits“', () => {
    render(<RatingCard initial={{ ok: false }} report={{ kind: 'loading' }} onThresholdsSaved={vi.fn()} />)
    expect(screen.getByText('Das hat gerade nicht geklappt. Bitte versuche es erneut.')).toBeInTheDocument()
    expect(screen.queryByText(cardMessages.noThresholds)).not.toBeInTheDocument()
  })

  it('AC-4: „Grenzwerte bearbeiten“ opens the dialog with the saved values', () => {
    const saved = { ...THRESHOLD_DEFAULTS, windYellow: 25 }
    render(<RatingCard initial={{ ok: true, thresholds: saved }} report={{ kind: 'idle' }} onThresholdsSaved={vi.fn()} />)
    fireEvent.click(editButton()!)
    expect(screen.getByRole('dialog', { name: 'Grenzwerte bearbeiten' })).toBeInTheDocument()
    expect((screen.getByLabelText('Wind: beachtenswert ab … km/h') as HTMLInputElement).value).toBe('25')
  })

  it('AC-2: first save switches to the stored limits and asks for a reload', async () => {
    ratingActions.saveThresholdsAction.mockResolvedValue({ ok: true, thresholds: THRESHOLD_DEFAULTS })
    const onThresholdsSaved = vi.fn()
    render(<RatingCard initial={noLimits} report={{ kind: 'idle' }} onThresholdsSaved={onThresholdsSaved} />)
    fireEvent.click(screen.getByRole('button', { name: 'Grenzwerte speichern' }))
    await waitFor(() => expect(onThresholdsSaved).toHaveBeenCalledTimes(1))
    expect(screen.getByText(cardMessages.noLocation)).toBeInTheDocument()
    expect(editButton()).toBeInTheDocument()
  })
})

describe('DashboardWeather — both cards on one forecast state', () => {
  it('AC-8: rates the forecast fetched by the place card, with one server call', async () => {
    ratingActions.loadForecastWithRating.mockResolvedValue(rated())
    render(<DashboardWeather initialLocation={{ ok: true, location: berlin }} initialThresholds={withLimits} />)
    expect(screen.getAllByTestId('rating-skeleton-day')).toHaveLength(3)
    await waitFor(() => expect(ratingList()).toBeInTheDocument())
    expect(screen.getByRole('list', { name: 'Vorhersage für drei Tage' })).toBeInTheDocument()
    expect(ratingActions.loadForecastWithRating).toHaveBeenCalledTimes(1)
    expect(weatherActions.loadForecast).not.toHaveBeenCalled()
  })

  it('EC-5, AC-2: saving limits while the forecast failed reloads; the rating appears only once it succeeds', async () => {
    ratingActions.loadForecastWithRating.mockResolvedValueOnce(failed(null))
    ratingActions.saveThresholdsAction.mockResolvedValue({ ok: true, thresholds: THRESHOLD_DEFAULTS })
    render(<DashboardWeather initialLocation={{ ok: true, location: berlin }} initialThresholds={noLimits} />)
    await waitFor(() => expect(ratingActions.loadForecastWithRating).toHaveBeenCalledTimes(1))
    const next = deferred<unknown>()
    ratingActions.loadForecastWithRating.mockReturnValueOnce(next.promise)
    fireEvent.click(screen.getByRole('button', { name: 'Grenzwerte speichern' }))
    await waitFor(() => expect(ratingActions.loadForecastWithRating).toHaveBeenCalledTimes(2))
    expect(ratingList()).not.toBeInTheDocument()
    await act(async () => next.resolve(rated()))
    expect(ratingList()).toBeInTheDocument()
  })

  it('EC-9: place removed in another tab → no-place sentence, no hint about an old check', async () => {
    ratingActions.loadForecastWithRating.mockResolvedValueOnce(rated())
    render(<DashboardWeather initialLocation={{ ok: true, location: berlin }} initialThresholds={withLimits} />)
    await waitFor(() => expect(ratingList()).toBeInTheDocument())
    ratingActions.loadForecastWithRating.mockResolvedValueOnce({ ok: false, code: 'no_location', rating: { status: 'unavailable', summary: null } })
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    await waitFor(() => expect(screen.getByText(cardMessages.noLocation)).toBeInTheDocument())
    expect(ratingList()).not.toBeInTheDocument()
    expect(screen.queryByText(/Letzte Prüfung/)).not.toBeInTheDocument()
  })

  it('without a place no rating is fetched at all', () => {
    render(<DashboardWeather initialLocation={{ ok: true, location: null }} initialThresholds={withLimits} />)
    expect(screen.getByText(cardMessages.noLocation)).toBeInTheDocument()
    expect(ratingActions.loadForecastWithRating).not.toHaveBeenCalled()
  })
})
