import type { ForecastDay } from '@/features/weather/forecast.schema'
import {
  ALL_WITHIN,
  checkedLine,
  displayedValues,
  lastCheckHint,
  levelWord,
  rateDay,
  rateForecast,
  reasonText,
  type RuleKey,
} from './rating.rules'
import { THRESHOLD_DEFAULTS } from './thresholds.schema'

const t = THRESHOLD_DEFAULTS // max 28/33, min 5/0, prob 40/70, sum 2/10, wind 30/50

/** A calm day far from every limit; override single values per test. */
const day = (over: Partial<ForecastDay> = {}): ForecastDay => ({
  date: '2026-12-09',
  temperatureMin: 10,
  temperatureMax: 20,
  precipitationProbability: 10,
  precipitationSum: 0,
  windSpeedMax: 10,
  ...over,
})

const levelOf = (over: Partial<ForecastDay>) => rateDay(day(over), t).level

describe('rateDay — each rule on, just below and just above the limit (AC-5, EC-1)', () => {
  const cases: { rule: RuleKey; field: keyof ForecastDay; yellow: number; red: number; below: number; above: number; lower?: boolean }[] = [
    { rule: 'maxTemp', field: 'temperatureMax', yellow: 28, red: 33, below: 0.1, above: 0.1 },
    { rule: 'precipProb', field: 'precipitationProbability', yellow: 40, red: 70, below: 1, above: 1 },
    { rule: 'precipSum', field: 'precipitationSum', yellow: 2, red: 10, below: 0.1, above: 0.1 },
    { rule: 'wind', field: 'windSpeedMax', yellow: 30, red: 50, below: 0.1, above: 0.1 },
  ]

  for (const c of cases) {
    it(`${c.rule}: upper limits are inclusive`, () => {
      expect(levelOf({ [c.field]: c.yellow - c.below })).toBe('green')
      expect(levelOf({ [c.field]: c.yellow })).toBe('yellow')
      expect(levelOf({ [c.field]: c.yellow + c.above })).toBe('yellow')
      expect(levelOf({ [c.field]: c.red - c.below })).toBe('yellow')
      expect(levelOf({ [c.field]: c.red })).toBe('red')
      expect(levelOf({ [c.field]: c.red + c.above })).toBe('red')
    })
  }

  it('minTemp: lower limits are inclusive (5,1 does not trigger, 5 does)', () => {
    expect(levelOf({ temperatureMin: 5.1 })).toBe('green')
    expect(levelOf({ temperatureMin: 5 })).toBe('yellow')
    expect(levelOf({ temperatureMin: 4.9 })).toBe('yellow')
    expect(levelOf({ temperatureMin: 0.1 })).toBe('yellow')
    expect(levelOf({ temperatureMin: 0 })).toBe('red')
    expect(levelOf({ temperatureMin: -0.1 })).toBe('red')
  })

  it('wind 49,9 is yellow, 50 is red (EC-1)', () => {
    expect(levelOf({ windSpeedMax: 49.9 })).toBe('yellow')
    expect(levelOf({ windSpeedMax: 50 })).toBe('red')
  })
})

describe('rounding before the comparison', () => {
  it('compares the displayed value: 49,96 km/h shows as 50 and is red', () => {
    expect(displayedValues(day({ windSpeedMax: 49.96 })).wind).toBe(50)
    expect(levelOf({ windSpeedMax: 49.96 })).toBe('red')
    expect(levelOf({ windSpeedMax: 49.94 })).toBe('yellow')
  })

  it('rounds half away from zero, probability to a whole number', () => {
    expect(displayedValues(day({ temperatureMin: -4.45, precipitationProbability: 39.5 }))).toMatchObject({ minTemp: -4.5, precipProb: 40 })
    expect(levelOf({ precipitationProbability: 39.4 })).toBe('green')
    expect(levelOf({ precipitationProbability: 39.5 })).toBe('yellow')
  })
})

describe('day colour and reasons (AC-6, AC-7, EC-2)', () => {
  it('a calm day is green without reasons', () => {
    expect(rateDay(day(), t)).toEqual({
      date: '2026-12-09',
      values: { maxTemp: 20, minTemp: 10, precipProb: 10, precipSum: 0, wind: 10 },
      level: 'green',
      reasons: [],
    })
  })

  it('mixed stages: the worst wins and every triggered rule is listed, red first, then rule order', () => {
    const rated = rateDay(day({ temperatureMax: 29, temperatureMin: 4, precipitationProbability: 75, precipitationSum: 12.3, windSpeedMax: 52 }), t)
    expect(rated.level).toBe('red')
    expect(rated.reasons.map((r) => `${r.level}:${r.rule}`)).toEqual([
      'red:precipProb',
      'red:precipSum',
      'red:wind',
      'yellow:maxTemp',
      'yellow:minTemp',
    ])
  })

  it('only yellow rules give a yellow day', () => {
    const rated = rateDay(day({ windSpeedMax: 30, precipitationSum: 2 }), t)
    expect(rated.level).toBe('yellow')
    expect(rated.reasons.map((r) => r.rule)).toEqual(['precipSum', 'wind'])
  })

  it('is deterministic and rates every day on its own', () => {
    const days = [day(), day({ date: '2026-12-10', windSpeedMax: 30 }), day({ date: '2026-12-11', temperatureMax: 34 })]
    const first = rateForecast(days, t)
    expect(rateForecast(days, t)).toEqual(first)
    expect(first.map((d) => d.level)).toEqual(['green', 'yellow', 'red'])
  })
})

describe('texts (AC-6, AC-7)', () => {
  it('names the colour as a word', () => {
    expect([levelWord('green'), levelWord('yellow'), levelWord('red')]).toEqual(['Grün', 'Gelb', 'Rot'])
    expect(ALL_WITHIN).toBe('Alle Werte liegen innerhalb deiner Grenzen.')
  })

  it('writes each reason in German number format', () => {
    const texts = rateDay(day({ temperatureMax: 34, temperatureMin: 4.5, precipitationProbability: 45, precipitationSum: 12.3, windSpeedMax: 52 }), t).reasons.map(reasonText)
    expect(texts).toEqual([
      'Rot: Höchsttemperatur 34 °C, kritisch ab 33 °C',
      'Rot: Niederschlagsmenge 12,3 mm, kritisch ab 10 mm',
      'Rot: Wind 52 km/h, kritisch ab 50 km/h',
      'Gelb: Tiefsttemperatur 4,5 °C, beachtenswert bei 5 °C oder kälter',
      'Gelb: Niederschlagswahrscheinlichkeit 45 %, beachtenswert ab 40 %',
    ])
  })

  it('writes the red minimum-temperature reason', () => {
    expect(reasonText({ rule: 'minTemp', level: 'red', value: -2, limit: 0 })).toBe('Rot: Tiefsttemperatur -2 °C, kritisch bei 0 °C oder kälter')
  })
})

describe('time lines (AC-8, AC-9)', () => {
  it('formats the check time in the given time zone', () => {
    expect(checkedLine('2026-12-09T07:45:00Z', 'Europe/Berlin')).toBe('Geprüft am Mi. 9.12. um 08:45')
  })

  it('formats the hint about the last check', () => {
    expect(lastCheckHint({ checkedAt: '2026-12-09T07:45:00Z', name: 'Neukirchen' }, 'Europe/Berlin')).toBe(
      'Keine aktuelle Bewertung möglich. Letzte Prüfung: Mi. 9.12. um 08:45 für Neukirchen',
    )
  })
})
