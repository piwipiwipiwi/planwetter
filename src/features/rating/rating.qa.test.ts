// Written by /qa PROJ-3: edge cases of the rating rule and the limit rules that the build tests
// do not cover — user-specific (non-default) limits, a yellow limit of 0, negative temperatures,
// odd text input, and time lines across midnight.
import type { ForecastDay } from '@/features/weather/forecast.schema'
import { checkedLine, lastCheckHint, rateDay, reasonText } from './rating.rules'
import { THRESHOLD_DEFAULTS, thresholdMessages, thresholdsSchema, type Thresholds } from './thresholds.schema'

const day = (over: Partial<ForecastDay> = {}): ForecastDay => ({
  date: '2026-12-09',
  temperatureMin: 10,
  temperatureMax: 20,
  precipitationProbability: 10,
  precipitationSum: 0,
  windSpeedMax: 10,
  ...over,
})

const limits = (over: Partial<Thresholds>): Thresholds => ({ ...THRESHOLD_DEFAULTS, ...over })

describe('rateDay with user limits (AC-5, EC-1)', () => {
  it('probability exactly 0 % with yellow from 0 % is yellow (EC-1 example)', () => {
    const rated = rateDay(day({ precipitationProbability: 0 }), limits({ precipProbYellow: 0, precipProbRed: 1 }))
    expect(rated.level).toBe('yellow')
    expect(rated.reasons).toEqual([{ rule: 'precipProb', level: 'yellow', value: 0, limit: 0 }])
    expect(rateDay(day({ precipitationProbability: 0.6 }), limits({ precipProbYellow: 0, precipProbRed: 1 })).level).toBe('red')
  })

  it('negative minimum limits: on, just above and just below (−3,5 yellow, −10 red)', () => {
    const t = limits({ minTempYellow: -3.5, minTempRed: -10 })
    expect(rateDay(day({ temperatureMin: -3.4 }), t).level).toBe('green')
    expect(rateDay(day({ temperatureMin: -3.5 }), t).level).toBe('yellow')
    expect(rateDay(day({ temperatureMin: -9.9 }), t).level).toBe('yellow')
    expect(rateDay(day({ temperatureMin: -10 }), t).level).toBe('red')
    // −9,96 is displayed as −10 and therefore red, like 49,96 km/h is 50.
    expect(rateDay(day({ temperatureMin: -9.96 }), t).level).toBe('red')
    expect(rateDay(day({ temperatureMin: -9.94 }), t).level).toBe('yellow')
  })

  it('decimal upper limits from the user (2,5 mm yellow, 7,5 mm red)', () => {
    const t = limits({ precipSumYellow: 2.5, precipSumRed: 7.5 })
    expect(rateDay(day({ precipitationSum: 2.44 }), t).level).toBe('green')
    expect(rateDay(day({ precipitationSum: 2.45 }), t).level).toBe('yellow')
    expect(rateDay(day({ precipitationSum: 7.5 }), t).level).toBe('red')
  })

  it('writes negative values and limits with a German decimal comma (EC-7)', () => {
    const t = limits({ minTempYellow: -3.5, minTempRed: -10 })
    const [reason] = rateDay(day({ temperatureMin: -4.25 }), t).reasons
    expect(reasonText(reason)).toBe('Gelb: Tiefsttemperatur -4,3 °C, beachtenswert bei -3,5 °C oder kälter')
  })
})

describe('thresholdsSchema — odd input (AC-3, EC-7)', () => {
  const text = (over: Partial<Record<keyof Thresholds, string>>) => ({
    maxTempYellow: '28',
    maxTempRed: '33',
    minTempYellow: '5',
    minTempRed: '0',
    precipProbYellow: '40',
    precipProbRed: '70',
    precipSumYellow: '2',
    precipSumRed: '10',
    windYellow: '30',
    windRed: '50',
    ...over,
  })
  const messageAt = (over: Partial<Record<keyof Thresholds, string>>, key: keyof Thresholds) => {
    const result = thresholdsSchema.safeParse(text(over))
    expect(result.success).toBe(false)
    return result.error?.issues.find((i) => i.path[0] === key)?.message
  }

  it('accepts negative decimal minimum limits with typographic minus and comma', () => {
    const result = thresholdsSchema.safeParse(text({ minTempYellow: ' −3,5 ', minTempRed: '-10' }))
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({ minTempYellow: -3.5, minTempRed: -10 })
  })

  it('rejects a red minimum that is not colder, also with negative values', () => {
    expect(messageAt({ minTempYellow: '−10', minTempRed: '−3,5' }, 'minTempRed')).toBe(thresholdMessages.redColder)
    expect(messageAt({ minTempYellow: '−3,5', minTempRed: '-3.5' }, 'minTempRed')).toBe(thresholdMessages.redColder)
  })

  it('rejects number-like text that is not a plain decimal', () => {
    for (const raw of ['1e1', '0x10', 'Infinity', '5,5,5', '5.', ',5', '+5', '1 000', '30 km/h']) {
      expect(messageAt({ windYellow: raw }, 'windYellow')).toBe(thresholdMessages.notANumber)
    }
  })

  it('rejects "30,0" km/h as not whole and keeps "4,0" °C', () => {
    expect(messageAt({ windYellow: '30,0' }, 'windYellow')).toBe(thresholdMessages.wholeNumber)
    expect(thresholdsSchema.safeParse(text({ minTempYellow: '4,0' })).data?.minTempYellow).toBe(4)
  })

  it('rejects just outside every range', () => {
    expect(messageAt({ maxTempRed: '50,1' }, 'maxTempRed')).toBe('Erlaubt sind Werte von −40 bis 50 °C.')
    expect(messageAt({ minTempRed: '−40,1' }, 'minTempRed')).toBe('Erlaubt sind Werte von −40 bis 50 °C.')
    expect(messageAt({ precipProbRed: '101' }, 'precipProbRed')).toBe('Erlaubt sind Werte von 0 bis 100 %.')
    expect(messageAt({ precipSumYellow: '−0,1' }, 'precipSumYellow')).toBe('Erlaubt sind Werte von 0 bis 200 mm.')
    expect(messageAt({ windRed: '201' }, 'windRed')).toBe('Erlaubt sind Werte von 0 bis 200 km/h.')
  })
})

describe('time lines across midnight (AC-8, AC-9)', () => {
  it('uses the local date, not the UTC date, and pads hours and minutes', () => {
    expect(checkedLine('2026-12-09T23:05:00Z', 'Europe/Berlin')).toBe('Geprüft am Do. 10.12. um 00:05')
    expect(lastCheckHint({ checkedAt: '2026-12-31T22:59:00Z', name: 'Bad Tölz' }, 'Europe/Berlin')).toBe(
      'Keine aktuelle Bewertung möglich. Letzte Prüfung: Do. 31.12. um 23:59 für Bad Tölz',
    )
  })
})
