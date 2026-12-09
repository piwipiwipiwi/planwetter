import { fireEvent, render, screen, within } from '@testing-library/react'
import { ForecastError } from './ForecastError'
import { ForecastSkeleton } from './ForecastSkeleton'
import { ForecastView } from './ForecastView'

const forecast = {
  location: { name: 'Berlin', region: null, country: 'Deutschland', latitude: 52.52, longitude: 13.41 },
  fetchedAt: '2026-12-09T13:32:10.000Z',
  days: [
    { date: '2026-12-09', temperatureMin: 3, temperatureMax: 8, precipitationProbability: 40, precipitationSum: 1.24, windSpeedMax: 25 },
    { date: '2026-12-10', temperatureMin: -1.5, temperatureMax: 2, precipitationProbability: 0, precipitationSum: 0, windSpeedMax: 12.3 },
    { date: '2026-12-11', temperatureMin: 0, temperatureMax: 4.1, precipitationProbability: 100, precipitationSum: 12, windSpeedMax: 60 },
  ],
}

describe('ForecastView', () => {
  it('AC-8, AC-9: three labelled days with the five values', () => {
    render(<ForecastView forecast={forecast} onRefresh={vi.fn()} timeZone="Europe/Berlin" />)
    const days = within(screen.getByRole('list', { name: 'Vorhersage für drei Tage' })).getAllByRole('listitem')
    expect(days).toHaveLength(3)
    expect(days[0]).toHaveTextContent('Heute, Mi. 9.12.')
    expect(days[0]).toHaveTextContent('3 bis 8 °C')
    expect(days[0]).toHaveTextContent('40 % · 1,2 mm')
    expect(days[0]).toHaveTextContent('bis 25 km/h')
    expect(days[1]).toHaveTextContent('Morgen, Do. 10.12.')
    expect(days[1]).toHaveTextContent('-1,5 bis 2 °C')
    expect(days[2]).toHaveTextContent('Übermorgen, Fr. 11.12.')
    expect(days[2]).toHaveTextContent('100 % · 12 mm')
  })

  it('AC-10: source and licence links with exact targets, fetch time in the given zone', () => {
    render(<ForecastView forecast={forecast} onRefresh={vi.fn()} timeZone="Europe/Berlin" />)
    const source = screen.getByRole('link', { name: 'Open-Meteo.com' })
    const licence = screen.getByRole('link', { name: 'CC BY 4.0' })
    expect(source).toHaveAttribute('href', 'https://open-meteo.com/')
    expect(licence).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/')
    for (const link of [source, licence]) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    expect(screen.getByText(/Wetterdaten:/).textContent).toBe(
      'Wetterdaten: Open-Meteo.com · Lizenz: CC BY 4.0 · abgerufen um 14:32',
    )
  })

  it('AC-10: the time follows the browser zone, not the place', () => {
    render(<ForecastView forecast={forecast} onRefresh={vi.fn()} timeZone="Asia/Tokyo" />)
    expect(screen.getByText(/abgerufen um/)).toHaveTextContent('abgerufen um 22:32')
  })

  it('AC-11, EC-1: „Aktualisieren“ calls refresh and is locked while refreshing', () => {
    const onRefresh = vi.fn()
    const { rerender } = render(<ForecastView forecast={forecast} onRefresh={onRefresh} />)
    fireEvent.click(screen.getByRole('button', { name: 'Aktualisieren' }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
    rerender(<ForecastView forecast={forecast} onRefresh={onRefresh} refreshing />)
    expect(screen.getByRole('button', { name: 'Aktualisieren' })).toBeDisabled()
  })
})

describe('ForecastSkeleton (AC-7)', () => {
  it('shows three day rows and no values', () => {
    render(<ForecastSkeleton />)
    expect(screen.getAllByTestId('forecast-skeleton-day')).toHaveLength(3)
    expect(screen.getByRole('status')).toHaveTextContent('Vorhersage wird geladen')
    expect(screen.queryByText(/°C|km\/h/)).not.toBeInTheDocument()
  })
})

describe('ForecastError (AC-12, AC-16)', () => {
  it('shows the message and retries', () => {
    const onRetry = vi.fn()
    render(<ForecastError message="Die Wetterdaten konnten gerade nicht geladen werden." onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Die Wetterdaten konnten gerade nicht geladen werden.')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
