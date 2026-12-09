import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const actions = {
  searchLocations: vi.fn(),
  saveSelectedLocation: vi.fn(),
  removeLocation: vi.fn(),
  loadForecast: vi.fn(),
}
vi.mock('../weather.actions', () => ({
  searchLocations: (...a: unknown[]) => actions.searchLocations(...a),
  saveSelectedLocation: (...a: unknown[]) => actions.saveSelectedLocation(...a),
  removeLocation: (...a: unknown[]) => actions.removeLocation(...a),
  loadForecast: (...a: unknown[]) => actions.loadForecast(...a),
}))
const toast = Object.assign(vi.fn(), { error: vi.fn() })
vi.mock('sonner', () => ({ toast }))

const { LocationWeatherSection } = await import('./LocationWeatherSection')

const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }
const tokyo = { name: 'Tokio', region: 'Tokio', country: 'Japan', latitude: 35.69, longitude: 139.69 }
const day = (date: string, max: number) => ({
  date, temperatureMin: 1, temperatureMax: max, precipitationProbability: 10, precipitationSum: 0, windSpeedMax: 5,
})
const forecastFor = (location: typeof berlin, max = 8) => ({
  ok: true as const,
  forecast: {
    location,
    fetchedAt: '2026-12-09T13:32:00.000Z',
    days: [day('2026-12-09', max), day('2026-12-10', max), day('2026-12-11', max)],
  },
})
function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}
const forecastList = () => screen.queryByRole('list', { name: 'Vorhersage für drei Tage' })

beforeEach(() => vi.clearAllMocks())

describe('LocationWeatherSection', () => {
  it('AC-1: no place → empty sentence, search field, no forecast fetch', () => {
    render(<LocationWeatherSection initial={{ ok: true, location: null }} />)
    expect(screen.getByRole('heading', { name: 'Ort & Vorhersage' })).toBeInTheDocument()
    expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument()
    expect(screen.getByLabelText('Ort suchen')).toBeInTheDocument()
    expect(actions.loadForecast).not.toHaveBeenCalled()
    expect(forecastList()).not.toBeInTheDocument()
  })

  it('AC-7: saved place → skeleton first, then the forecast', async () => {
    const answer = deferred<unknown>()
    actions.loadForecast.mockReturnValue(answer.promise)
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    expect(screen.getByText('Berlin')).toBeInTheDocument()
    expect(screen.getAllByTestId('forecast-skeleton-day')).toHaveLength(3)
    await act(async () => answer.resolve(forecastFor(berlin)))
    expect(forecastList()).toBeInTheDocument()
    expect(screen.queryByTestId('forecast-skeleton-day')).not.toBeInTheDocument()
    expect(actions.loadForecast).toHaveBeenCalledTimes(1)
  })

  it('AC-5, AC-7: choosing a hit saves, confirms and fetches the new forecast', async () => {
    actions.searchLocations.mockResolvedValue({ ok: true, hits: [berlin] })
    actions.saveSelectedLocation.mockResolvedValue({ ok: true, location: berlin })
    actions.loadForecast.mockResolvedValue(forecastFor(berlin))
    render(<LocationWeatherSection initial={{ ok: true, location: null }} />)
    fireEvent.change(screen.getByLabelText('Ort suchen'), { target: { value: 'Berlin' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Berlin — Land Berlin, Deutschland' }))
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    expect(actions.saveSelectedLocation).toHaveBeenCalledWith(berlin)
    expect(toast).toHaveBeenCalledWith('Ort gespeichert')
    expect(screen.getByText('Land Berlin, Deutschland')).toBeInTheDocument()
    expect(screen.queryByText('Noch kein Ort gespeichert.')).not.toBeInTheDocument()
  })

  it('storage failure on save → error toast, place unchanged', async () => {
    actions.searchLocations.mockResolvedValue({ ok: true, hits: [berlin] })
    actions.saveSelectedLocation.mockResolvedValue({ ok: false, code: 'storage_failed' })
    render(<LocationWeatherSection initial={{ ok: true, location: null }} />)
    fireEvent.change(screen.getByLabelText('Ort suchen'), { target: { value: 'Berlin' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    fireEvent.click(await screen.findByRole('button', { name: /Berlin —/ }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Das hat gerade nicht geklappt. Bitte versuche es erneut.'))
    expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument()
    expect(actions.loadForecast).not.toHaveBeenCalled()
  })

  it('AC-6: confirmed removal → empty state, forecast gone, toast', async () => {
    actions.loadForecast.mockResolvedValue(forecastFor(berlin))
    actions.removeLocation.mockResolvedValue({ ok: true })
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Ort entfernen' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Ort entfernen' }))
    await waitFor(() => expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument())
    expect(forecastList()).not.toBeInTheDocument()
    expect(toast).toHaveBeenCalledWith('Ort entfernt')
  })

  it('AC-11, AC-14: refresh shows the skeleton; a failed refresh drops the old values', async () => {
    const second = deferred<unknown>()
    actions.loadForecast.mockResolvedValueOnce(forecastFor(berlin)).mockReturnValueOnce(second.promise)
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    expect(screen.getAllByTestId('forecast-skeleton-day')).toHaveLength(3)
    expect(forecastList()).not.toBeInTheDocument()
    await act(async () => second.resolve({ ok: false, code: 'timeout' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Die Wetterdaten konnten gerade nicht geladen werden.')
    expect(forecastList()).not.toBeInTheDocument()
    expect(screen.queryByText(/°C/)).not.toBeInTheDocument()
  })

  it('AC-12, AC-16: retry after an error shows the forecast', async () => {
    actions.loadForecast.mockResolvedValueOnce({ ok: false, code: 'unavailable' }).mockResolvedValueOnce(forecastFor(berlin))
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Erneut versuchen' }))
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('a thrown forecast action shows the fixed error, no details', async () => {
    actions.loadForecast.mockRejectedValue(new Error('fetch failed 10.0.0.1'))
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Die Wetterdaten konnten gerade nicht geladen werden.')
    expect(alert).not.toHaveTextContent('10.0.0.1')
  })

  it('EC-3: a late answer for the old place is dropped after a new place is saved', async () => {
    const old = deferred<unknown>()
    actions.loadForecast.mockReturnValueOnce(old.promise).mockResolvedValueOnce(forecastFor(tokyo, 20))
    actions.searchLocations.mockResolvedValue({ ok: true, hits: [tokyo] })
    actions.saveSelectedLocation.mockResolvedValue({ ok: true, location: tokyo })
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ort ändern' }))
    fireEvent.change(screen.getByLabelText('Ort suchen'), { target: { value: 'Tokio' } })
    fireEvent.click(screen.getByRole('button', { name: 'Suchen' }))
    fireEvent.click(await screen.findByRole('button', { name: /Tokio —/ }))
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    await act(async () => old.resolve(forecastFor(berlin, 8)))
    expect(screen.getByText('Tokio')).toBeInTheDocument()
    expect(screen.queryByText('Berlin')).not.toBeInTheDocument()
    expect(forecastList()).toHaveTextContent('1 bis 20 °C')
  })

  it('EC-3: a forecast still running when the place is removed is dropped', async () => {
    const pending = deferred<unknown>()
    actions.loadForecast.mockReturnValue(pending.promise)
    actions.removeLocation.mockResolvedValue({ ok: true })
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ort entfernen' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Ort entfernen' }))
    await waitFor(() => expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument())
    await act(async () => pending.resolve(forecastFor(berlin)))
    expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument()
    expect(forecastList()).not.toBeInTheDocument()
  })

  it('EC-7: refresh after removal in another tab → empty state', async () => {
    actions.loadForecast.mockResolvedValueOnce(forecastFor(berlin)).mockResolvedValueOnce({ ok: false, code: 'no_location' })
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    await waitFor(() => expect(screen.getByText('Noch kein Ort gespeichert.')).toBeInTheDocument())
    expect(forecastList()).not.toBeInTheDocument()
  })

  it('EC-2: a place changed in another tab is shown with its forecast after refresh', async () => {
    actions.loadForecast.mockResolvedValueOnce(forecastFor(berlin)).mockResolvedValueOnce(forecastFor(tokyo))
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} />)
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    await waitFor(() => expect(screen.getByText('Tokio')).toBeInTheDocument())
    expect(screen.queryByText('Berlin')).not.toBeInTheDocument()
  })

  it('a failed database read shows an error, not the empty state; retry loads the place', async () => {
    actions.loadForecast.mockResolvedValue(forecastFor(berlin))
    render(<LocationWeatherSection initial={{ ok: false }} />)
    expect(screen.queryByText('Noch kein Ort gespeichert.')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Das hat gerade nicht geklappt. Bitte versuche es erneut.')
    expect(screen.queryByLabelText('Ort suchen')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    await waitFor(() => expect(screen.getByText('Berlin')).toBeInTheDocument())
    expect(forecastList()).toBeInTheDocument()
  })
})

describe('LocationWeatherSection — optional inputs for a neighbouring card (PROJ-3)', () => {
  const withExtra = (location: typeof berlin) => ({ ...forecastFor(location), extra: 'rating' })

  it('uses the given loader instead of loadForecast and reports loading, then ok with the full result', async () => {
    const loader = vi.fn().mockResolvedValue(withExtra(berlin))
    const reports: unknown[] = []
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader} onForecastChange={(r) => reports.push(r)} />)
    await waitFor(() => expect(forecastList()).toBeInTheDocument())
    expect(actions.loadForecast).not.toHaveBeenCalled()
    expect(loader).toHaveBeenCalledTimes(1)
    expect(reports).toEqual([{ kind: 'loading' }, { kind: 'ok', result: withExtra(berlin) }])
  })

  it('reports idle without a place and an error with the full result', async () => {
    const reports: unknown[] = []
    const { unmount } = render(<LocationWeatherSection initial={{ ok: true, location: null }} onForecastChange={(r) => reports.push(r)} />)
    expect(reports).toEqual([{ kind: 'idle' }])
    unmount()

    reports.length = 0
    const loader = vi.fn().mockResolvedValue({ ok: false, code: 'timeout', extra: 'x' })
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader} onForecastChange={(r) => reports.push(r)} />)
    await waitFor(() => expect(reports).toHaveLength(2))
    expect(reports[1]).toEqual({ kind: 'error', result: { ok: false, code: 'timeout', extra: 'x' } })
  })

  it('reports a thrown loader as an error and a failed place read as storage_failed', async () => {
    const reports: unknown[] = []
    const loader = vi.fn().mockRejectedValue(new Error('network'))
    render(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader} onForecastChange={(r) => reports.push(r)} />)
    await waitFor(() => expect(reports).toHaveLength(2))
    expect(reports[1]).toEqual({ kind: 'error', result: { ok: false, code: 'unavailable' } })

    const failed: unknown[] = []
    render(<LocationWeatherSection initial={{ ok: false }} loader={loader} onForecastChange={(r) => failed.push(r)} />)
    expect(failed).toEqual([{ kind: 'error', result: { ok: false, code: 'storage_failed' } }])
  })

  it('EC-6: a late, dropped answer is never reported', async () => {
    const first = deferred<unknown>()
    const second = deferred<unknown>()
    const loader = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const reports: { kind: string }[] = []
    const { rerender } = render(
      <LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader} onForecastChange={(r) => reports.push(r)} reloadSignal={0} />,
    )
    rerender(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader} onForecastChange={(r) => reports.push(r)} reloadSignal={1} />)
    expect(loader).toHaveBeenCalledTimes(2)
    await act(async () => second.resolve({ ok: false, code: 'unavailable' }))
    await act(async () => first.resolve(withExtra(berlin)))
    expect(reports.map((r) => r.kind)).toEqual(['loading', 'loading', 'error'])
    expect(forecastList()).not.toBeInTheDocument()
  })

  it('the reload signal reloads only with a saved place, not on first render', async () => {
    const loader = vi.fn().mockResolvedValue(withExtra(berlin))
    const { rerender } = render(<LocationWeatherSection initial={{ ok: true, location: null }} loader={loader} reloadSignal={0} />)
    rerender(<LocationWeatherSection initial={{ ok: true, location: null }} loader={loader} reloadSignal={1} />)
    expect(loader).not.toHaveBeenCalled()

    const loader2 = vi.fn().mockResolvedValue(withExtra(berlin))
    const view = render(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader2} reloadSignal={5} />)
    await waitFor(() => expect(loader2).toHaveBeenCalledTimes(1))
    view.rerender(<LocationWeatherSection initial={{ ok: true, location: berlin }} loader={loader2} reloadSignal={6} />)
    await waitFor(() => expect(loader2).toHaveBeenCalledTimes(2))
  })
})
