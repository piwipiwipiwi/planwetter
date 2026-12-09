import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const searchLocations = vi.fn()
vi.mock('../weather.actions', () => ({ searchLocations: (...a: unknown[]) => searchLocations(...a) }))

const { LocationSearch } = await import('./LocationSearch')
const { SavedLocation } = await import('./SavedLocation')

const frankfurt = { name: 'Frankfurt (Oder)', region: 'Brandenburg', country: 'Deutschland', latitude: 52.34, longitude: 14.55 }
const monaco = { name: 'Monaco', region: null, country: 'Monaco', latitude: 43.73, longitude: 7.42 }

function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

const field = () => screen.getByLabelText('Ort suchen')
const searchButton = () => screen.getByRole('button', { name: 'Suchen' })
function search(text: string) {
  fireEvent.change(field(), { target: { value: text } })
  fireEvent.click(searchButton())
}

beforeEach(() => vi.clearAllMocks())

describe('LocationSearch', () => {
  it('AC-2, EC-8: lists hits as „Name — Region, Land“, as plain text', async () => {
    searchLocations.mockResolvedValue({ ok: true, hits: [frankfurt, monaco, { ...monaco, name: '<b>x</b>' }] })
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Frankfurt (Oder)')
    expect(await screen.findByRole('button', { name: 'Frankfurt (Oder) — Brandenburg, Deutschland' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Monaco — Monaco' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '<b>x</b> — Monaco' })).toBeInTheDocument()
    expect(searchLocations).toHaveBeenCalledWith('Frankfurt (Oder)')
  })

  it('AC-2, EC-9: same-named places are told apart by district, coordinates only where lines still match', async () => {
    const neukirchen = { name: 'Neukirchen', region: 'Schleswig-Holstein', country: 'Deutschland' }
    searchLocations.mockResolvedValue({
      ok: true,
      hits: [
        { ...neukirchen, district: 'Kreis Ostholstein', latitude: 54.3214, longitude: 11.0071 },
        { ...neukirchen, district: 'Kreis Ostholstein', latitude: 54.1689, longitude: 10.8251 },
        { ...neukirchen, district: 'Kreis Nordfriesland', latitude: 54.8, longitude: 8.85 },
      ],
    })
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Neukirchen')
    const list = await screen.findByRole('list', { name: 'Treffer' })
    const names = Array.from(list.querySelectorAll('button')).map((b) => b.textContent)
    expect(names).toEqual([
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,32° N, 11,01° O',
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,17° N, 10,83° O',
      'Neukirchen — Kreis Nordfriesland, Schleswig-Holstein, Deutschland',
    ])
  })

  it('AC-5: the saved line keeps „Region, Land“ even when the chosen hit had a district', async () => {
    const hit = { name: 'Neukirchen', district: 'Kreis Ostholstein', region: 'Schleswig-Holstein', country: 'Deutschland', latitude: 54.32, longitude: 11.01 }
    searchLocations.mockResolvedValue({ ok: true, hits: [hit] })
    const onSelect = vi.fn(async () => {})
    render(<LocationSearch onSelect={onSelect} />)
    search('Neukirchen')
    fireEvent.click(await screen.findByRole('button', { name: /Neukirchen/ }))
    expect(onSelect).toHaveBeenCalledWith(hit)
    render(<SavedLocation location={hit} changing={false} onChange={vi.fn()} onRemove={vi.fn()} />)
    expect(screen.getByText('Schleswig-Holstein, Deutschland')).toBeInTheDocument()
    expect(screen.queryAllByText(/Kreis Ostholstein/)).toHaveLength(1)
  })

  it('AC-3: too short or too long → field message, no search', async () => {
    render(<LocationSearch onSelect={vi.fn()} />)
    search('  a ')
    expect(await screen.findByText('Bitte gib mindestens 2 Zeichen ein.')).toBeInTheDocument()
    search('x'.repeat(101))
    expect(await screen.findByText('Bitte gib höchstens 100 Zeichen ein.')).toBeInTheDocument()
    expect(searchLocations).not.toHaveBeenCalled()
  })

  it('AC-4: no hits → fixed message', async () => {
    searchLocations.mockResolvedValue({ ok: false, code: 'no_results', message: 'Kein Ort gefunden. Prüfe die Schreibweise.' })
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Xyzzy')
    expect(await screen.findByRole('status')).toHaveTextContent('Kein Ort gefunden. Prüfe die Schreibweise.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
  })

  it('AC-15, AC-16: outage → message and „Erneut versuchen“ repeats the same search', async () => {
    searchLocations
      .mockResolvedValueOnce({ ok: false, code: 'timeout', message: 'Die Ortssuche ist gerade nicht erreichbar.' })
      .mockResolvedValueOnce({ ok: true, hits: [monaco] })
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Monaco')
    expect(await screen.findByRole('alert')).toHaveTextContent('Die Ortssuche ist gerade nicht erreichbar.')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByRole('button', { name: 'Monaco — Monaco' })).toBeInTheDocument()
    expect(searchLocations).toHaveBeenNthCalledWith(2, 'Monaco')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('AC-15: a thrown action shows the fixed message, no details', async () => {
    searchLocations.mockRejectedValue(new Error('ECONNRESET 10.0.0.1'))
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Monaco')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Die Ortssuche ist gerade nicht erreichbar.')
    expect(alert).not.toHaveTextContent('ECONNRESET')
  })

  it('EC-1: the search button is locked while searching; a double click searches once', async () => {
    const pending = deferred<unknown>()
    searchLocations.mockReturnValue(pending.promise)
    render(<LocationSearch onSelect={vi.fn()} />)
    search('Monaco')
    await waitFor(() => expect(searchButton()).toBeDisabled())
    fireEvent.click(searchButton())
    expect(searchLocations).toHaveBeenCalledTimes(1)
    await act(async () => pending.resolve({ ok: true, hits: [monaco] }))
    expect(searchButton()).toBeEnabled()
  })

  it('AC-5, EC-1: selecting a hit saves it once; all hits are locked until it settles', async () => {
    searchLocations.mockResolvedValue({ ok: true, hits: [frankfurt, monaco] })
    const saving = deferred<void>()
    const onSelect = vi.fn(() => saving.promise)
    render(<LocationSearch onSelect={onSelect} />)
    search('Fr')
    const hit = await screen.findByRole('button', { name: /Frankfurt/ })
    fireEvent.click(hit)
    fireEvent.click(hit)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith(frankfurt)
    expect(screen.getByRole('button', { name: /Monaco/ })).toBeDisabled()
    await act(async () => saving.resolve())
    expect(screen.getByRole('button', { name: /Monaco/ })).toBeEnabled()
  })

  it('offers „Abbrechen“ only when opened from „Ort ändern“', () => {
    const onCancel = vi.fn()
    const { rerender } = render(<LocationSearch onSelect={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Abbrechen' })).not.toBeInTheDocument()
    rerender(<LocationSearch onSelect={vi.fn()} onCancel={onCancel} />)
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
