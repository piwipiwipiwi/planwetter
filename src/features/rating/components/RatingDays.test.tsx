import { render, screen, within } from '@testing-library/react'
import { rateForecast } from '../rating.rules'
import { THRESHOLD_DEFAULTS } from '../thresholds.schema'
import { RatingDays } from './RatingDays'
import { RatingSkeleton } from './RatingSkeleton'

const day = (date: string, over: Record<string, number> = {}) => ({
  date,
  temperatureMin: 10,
  temperatureMax: 20,
  precipitationProbability: 10,
  precipitationSum: 0,
  windSpeedMax: 10,
  ...over,
})
const days = rateForecast(
  [
    day('2026-12-09'),
    day('2026-12-10', { windSpeedMax: 30 }),
    day('2026-12-11', { temperatureMax: 34, temperatureMin: 4.5, precipitationProbability: 45 }),
  ],
  THRESHOLD_DEFAULTS,
)

describe('RatingDays', () => {
  it('AC-6: three rows with day label and a badge carrying colour and word', () => {
    render(<RatingDays days={days} checkedAt="2026-12-09T07:45:00Z" timeZone="Europe/Berlin" />)
    const rows = within(screen.getByRole('list', { name: 'Bewertung für drei Tage' })).getAllByRole('listitem', {
      name: /^(Heute|Morgen|Übermorgen)/,
    })
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveAccessibleName('Heute, Mi. 9.12.: Grün')
    expect(rows[1]).toHaveAccessibleName('Morgen, Do. 10.12.: Gelb')
    expect(rows[2]).toHaveAccessibleName('Übermorgen, Fr. 11.12.: Rot')
    expect(within(rows[0]).getByText('Grün')).toHaveAttribute('data-level', 'green')
    expect(within(rows[2]).getByText('Rot').className).toMatch(/bg-status-red-bg/)
  })

  it('AC-6, AC-7: green sentence or the reasons, red before yellow', () => {
    render(<RatingDays days={days} checkedAt="2026-12-09T07:45:00Z" timeZone="Europe/Berlin" />)
    expect(screen.getByText('Alle Werte liegen innerhalb deiner Grenzen.')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Gründe für Morgen, Do. 10.12.' })).getByRole('listitem')).toHaveTextContent(
      'Gelb: Wind 30 km/h, beachtenswert ab 30 km/h',
    )
    const reasons = within(screen.getByRole('list', { name: 'Gründe für Übermorgen, Fr. 11.12.' }))
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(reasons).toEqual([
      'Rot: Höchsttemperatur 34 °C, kritisch ab 33 °C',
      'Gelb: Tiefsttemperatur 4,5 °C, beachtenswert bei 5 °C oder kälter',
      'Gelb: Niederschlagswahrscheinlichkeit 45 %, beachtenswert ab 40 %',
    ])
  })

  it('AC-8: shows the check time', () => {
    render(<RatingDays days={days} checkedAt="2026-12-09T07:45:00Z" timeZone="Europe/Berlin" />)
    expect(screen.getByText('Geprüft am Mi. 9.12. um 08:45')).toBeInTheDocument()
  })
})

describe('RatingSkeleton (AC-11)', () => {
  it('shows three day rows and no colour', () => {
    render(<RatingSkeleton />)
    expect(screen.getAllByTestId('rating-skeleton-day')).toHaveLength(3)
    expect(screen.getByRole('status')).toHaveTextContent('Bewertung wird geladen')
    expect(screen.queryByText(/Grün|Gelb|Rot/)).not.toBeInTheDocument()
  })
})
