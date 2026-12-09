import { THRESHOLD_DEFAULTS, thresholdMessages, thresholdsSchema, toFormValues, type ThresholdFormValues } from './thresholds.schema'

const valid = (): ThresholdFormValues => toFormValues(THRESHOLD_DEFAULTS)

/** Messages per field of a failed parse. */
function errorsOf(input: Partial<Record<string, unknown>>): Record<string, string> {
  const result = thresholdsSchema.safeParse(input)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [String(issue.path[0]), issue.message]))
}

describe('thresholdsSchema — valid input (AC-1, EC-7)', () => {
  it('accepts the suggested values and returns numbers', () => {
    expect(thresholdsSchema.parse(valid())).toEqual(THRESHOLD_DEFAULTS)
  })

  it('reads comma, point, minus and typographic minus', () => {
    const parsed = thresholdsSchema.parse({ ...valid(), minTempYellow: ' 4,5 ', minTempRed: '−3', maxTempYellow: '27.5', precipSumYellow: '0,5' })
    expect(parsed.minTempYellow).toBe(4.5)
    expect(parsed.minTempRed).toBe(-3)
    expect(parsed.maxTempYellow).toBe(27.5)
    expect(parsed.precipSumYellow).toBe(0.5)
  })

  it('accepts the range limits exactly', () => {
    const parsed = thresholdsSchema.parse({
      ...valid(),
      maxTempYellow: '-40',
      maxTempRed: '50',
      precipProbYellow: '0',
      precipProbRed: '100',
      precipSumYellow: '0',
      precipSumRed: '200',
      windYellow: '0',
      windRed: '200',
    })
    expect(parsed).toMatchObject({ maxTempYellow: -40, maxTempRed: 50, precipProbRed: 100, precipSumRed: 200, windRed: 200 })
  })
})

describe('thresholdsSchema — rejected input (AC-3)', () => {
  it('requires every field', () => {
    expect(errorsOf({ ...valid(), windRed: '  ' })).toEqual({ windRed: thresholdMessages.required })
    expect(errorsOf({ ...valid(), windRed: undefined })).toEqual({ windRed: thresholdMessages.required })
  })

  it('rejects text that is not a number', () => {
    expect(errorsOf({ ...valid(), maxTempRed: 'warm' })).toEqual({ maxTempRed: thresholdMessages.notANumber })
    expect(errorsOf({ ...valid(), maxTempRed: '1,2,3' })).toEqual({ maxTempRed: thresholdMessages.notANumber })
  })

  it('rejects values outside the ranges, per unit', () => {
    expect(errorsOf({ ...valid(), maxTempRed: '50,1' })).toEqual({ maxTempRed: 'Erlaubt sind Werte von −40 bis 50 °C.' })
    expect(errorsOf({ ...valid(), minTempRed: '-40,1' })).toEqual({ minTempRed: 'Erlaubt sind Werte von −40 bis 50 °C.' })
    expect(errorsOf({ ...valid(), precipProbRed: '101' })).toEqual({ precipProbRed: 'Erlaubt sind Werte von 0 bis 100 %.' })
    expect(errorsOf({ ...valid(), precipSumRed: '200,1' })).toEqual({ precipSumRed: 'Erlaubt sind Werte von 0 bis 200 mm.' })
    expect(errorsOf({ ...valid(), windYellow: '-1' })).toEqual({ windYellow: 'Erlaubt sind Werte von 0 bis 200 km/h.' })
  })

  it('allows one decimal for °C and mm, none for % and km/h', () => {
    expect(errorsOf({ ...valid(), maxTempYellow: '27,55' })).toEqual({ maxTempYellow: thresholdMessages.oneDecimal })
    expect(errorsOf({ ...valid(), precipSumYellow: '1,25' })).toEqual({ precipSumYellow: thresholdMessages.oneDecimal })
    expect(errorsOf({ ...valid(), precipProbYellow: '40,5' })).toEqual({ precipProbYellow: thresholdMessages.wholeNumber })
    expect(errorsOf({ ...valid(), windYellow: '30.5' })).toEqual({ windYellow: thresholdMessages.wholeNumber })
  })

  it('requires yellow strictly milder than red, reported at the red field', () => {
    expect(errorsOf({ ...valid(), maxTempRed: '28' })).toEqual({ maxTempRed: thresholdMessages.redHigher })
    expect(errorsOf({ ...valid(), precipProbRed: '30' })).toEqual({ precipProbRed: thresholdMessages.redHigher })
    expect(errorsOf({ ...valid(), precipSumRed: '2' })).toEqual({ precipSumRed: thresholdMessages.redHigher })
    expect(errorsOf({ ...valid(), windRed: '30' })).toEqual({ windRed: thresholdMessages.redHigher })
    expect(errorsOf({ ...valid(), minTempRed: '5' })).toEqual({ minTempRed: thresholdMessages.redColder })
    expect(errorsOf({ ...valid(), minTempRed: '6' })).toEqual({ minTempRed: thresholdMessages.redColder })
  })

  it('rejects a non-object input', () => {
    expect(thresholdsSchema.safeParse(null).success).toBe(false)
  })
})

describe('toFormValues', () => {
  it('formats with a German decimal comma and no grouping', () => {
    expect(toFormValues({ ...THRESHOLD_DEFAULTS, minTempYellow: 4.5, minTempRed: -3 })).toMatchObject({ minTempYellow: '4,5', minTempRed: '-3' })
  })
})
