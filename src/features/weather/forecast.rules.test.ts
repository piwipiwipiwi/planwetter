import {
  dayLabel,
  forecastErrorMessage,
  formatCoordinates,
  formatFetchedTime,
  formatPrecipitation,
  formatTemperature,
  formatWind,
  hitLabels,
  placeDetail,
  searchErrorMessage,
  toForecast,
} from './forecast.rules'

const day = (date: string) => ({
  date,
  temperatureMin: 1,
  temperatureMax: 2,
  precipitationProbability: 3,
  precipitationSum: 4,
  windSpeedMax: 5,
})
const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }

describe('toForecast (AC-8, AC-10)', () => {
  it('keeps exactly three days and stamps the given time in UTC', () => {
    const days = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'].map(day)
    const result = toForecast(berlin, days, new Date('2026-12-09T13:32:10Z'))
    expect(result.days.map((d) => d.date)).toEqual(['2026-12-09', '2026-12-10', '2026-12-11'])
    expect(result.fetchedAt).toBe('2026-12-09T13:32:10.000Z')
    expect(result.location).toBe(berlin)
  })
})

describe('dayLabel (AC-9)', () => {
  it('names the three days from the date at the location', () => {
    expect(dayLabel('2026-12-09', 0)).toBe('Heute, Mi. 9.12.')
    expect(dayLabel('2026-12-10', 1)).toBe('Morgen, Do. 10.12.')
    expect(dayLabel('2026-12-11', 2)).toBe('Übermorgen, Fr. 11.12.')
  })

  it('uses the location date even across a year change', () => {
    expect(dayLabel('2026-12-31', 0)).toBe('Heute, Do. 31.12.')
    expect(dayLabel('2027-01-01', 1)).toBe('Morgen, Fr. 1.1.')
  })
})

describe('number formats', () => {
  it('formats German numbers with at most one decimal', () => {
    expect(formatTemperature(3, 8)).toBe('3 bis 8 °C')
    expect(formatTemperature(-1.25, 4.06)).toBe('-1,3 bis 4,1 °C')
    expect(formatPrecipitation(40, 1.24)).toBe('40 % · 1,2 mm')
    expect(formatPrecipitation(39.6, 0)).toBe('40 % · 0 mm')
    expect(formatWind(25)).toBe('bis 25 km/h')
    expect(formatWind(12.34)).toBe('bis 12,3 km/h')
  })
})

describe('formatFetchedTime (AC-10)', () => {
  it('shows hours and minutes in the given time zone', () => {
    expect(formatFetchedTime('2026-12-09T13:32:10Z', 'Europe/Berlin')).toBe('14:32')
    expect(formatFetchedTime('2026-12-09T13:32:10Z', 'America/New_York')).toBe('08:32')
  })
})

describe('placeDetail', () => {
  it('shows region and country, or the country alone', () => {
    expect(placeDetail(berlin)).toBe('Land Berlin, Deutschland')
    expect(placeDetail({ region: null, country: 'Monaco' })).toBe('Monaco')
  })
})

describe('hitLabels (AC-2, EC-9)', () => {
  const place = (patch: Record<string, unknown> = {}) => ({
    name: 'Neukirchen',
    district: 'Kreis Ostholstein' as string | undefined,
    region: 'Schleswig-Holstein' as string | null,
    country: 'Deutschland',
    latitude: 54.3214,
    longitude: 11.0071,
    ...patch,
  })

  it('shows name, district, region and country', () => {
    expect(hitLabels([place()])).toEqual(['Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland'])
  })

  it('leaves out a missing district or region together with its comma', () => {
    expect(hitLabels([place({ district: undefined }), place({ name: 'Tokio', district: undefined, region: null, country: 'Japan' })])).toEqual([
      'Neukirchen — Schleswig-Holstein, Deutschland',
      'Tokio — Japan',
    ])
  })

  it('tells two same-named places apart by their district without coordinates', () => {
    expect(hitLabels([place(), place({ district: 'Kreis Plön', latitude: 54.2 })])).toEqual([
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland',
      'Neukirchen — Kreis Plön, Schleswig-Holstein, Deutschland',
    ])
  })

  it('adds rounded coordinates only to the lines that are still the same', () => {
    expect(
      hitLabels([place(), place({ name: 'Neustadt' }), place({ latitude: 54.1689, longitude: 10.8251 })]),
    ).toEqual([
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,32° N, 11,01° O',
      'Neustadt — Kreis Ostholstein, Schleswig-Holstein, Deutschland',
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,17° N, 10,83° O',
    ])
  })

  it('marks every member of a three-way tie', () => {
    const labels = hitLabels([place(), place({ latitude: 53 }), place({ latitude: 52 })])
    expect(labels.every((label) => label.includes(' · '))).toBe(true)
    expect(new Set(labels).size).toBe(3)
  })

  it('keeps the lines when even the rounded coordinates match', () => {
    const labels = hitLabels([place(), place({ latitude: 54.3199, longitude: 11.0149 })])
    expect(labels).toEqual([
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,32° N, 11,01° O',
      'Neukirchen — Kreis Ostholstein, Schleswig-Holstein, Deutschland · 54,32° N, 11,01° O',
    ])
  })
})

describe('formatCoordinates (EC-9)', () => {
  it('uses south and west for negative values, without a sign', () => {
    expect(formatCoordinates(-33.8688, -151.2093)).toBe('33,87° S, 151,21° W')
  })

  it('keeps two decimals and treats a value that rounds to zero as north/east', () => {
    expect(formatCoordinates(-0.001, 0.1)).toBe('0,00° N, 0,10° O')
  })
})

describe('fixed messages (AC-4, AC-12, AC-15)', () => {
  it('maps search codes', () => {
    expect(searchErrorMessage('no_results')).toBe('Kein Ort gefunden. Prüfe die Schreibweise.')
    for (const code of ['timeout', 'unavailable', 'invalid_data'] as const) {
      expect(searchErrorMessage(code)).toBe('Die Ortssuche ist gerade nicht erreichbar.')
    }
  })

  it('maps forecast codes', () => {
    for (const code of ['timeout', 'unavailable', 'invalid_data'] as const) {
      expect(forecastErrorMessage(code)).toBe('Die Wetterdaten konnten gerade nicht geladen werden.')
    }
    expect(forecastErrorMessage('storage_failed')).toBe('Das hat gerade nicht geklappt. Bitte versuche es erneut.')
  })
})
