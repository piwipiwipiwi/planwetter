// PROJ-3 rules for the ten limits — shared by the browser form and the server action (AC-1, AC-3,
// EC-7, EC-8). Pure: Zod only. Input is text as typed (comma or point, "-" or "−"), output numbers.
import { z } from 'zod'

export const THRESHOLD_KEYS = [
  'maxTempYellow',
  'maxTempRed',
  'minTempYellow',
  'minTempRed',
  'precipProbYellow',
  'precipProbRed',
  'precipSumYellow',
  'precipSumRed',
  'windYellow',
  'windRed',
] as const

export type ThresholdKey = (typeof THRESHOLD_KEYS)[number]
export type Thresholds = Record<ThresholdKey, number>
export type ThresholdFormValues = Record<ThresholdKey, string>

/** Suggested values for a user without saved limits (AC-1). Never used for rating (EC-8). */
export const THRESHOLD_DEFAULTS: Thresholds = {
  maxTempYellow: 28,
  maxTempRed: 33,
  minTempYellow: 5,
  minTempRed: 0,
  precipProbYellow: 40,
  precipProbRed: 70,
  precipSumYellow: 2,
  precipSumRed: 10,
  windYellow: 30,
  windRed: 50,
}

export const thresholdMessages = {
  required: 'Bitte gib einen Wert ein.',
  notANumber: 'Bitte gib eine Zahl ein.',
  oneDecimal: 'Bitte höchstens eine Nachkommastelle.',
  wholeNumber: 'Bitte eine ganze Zahl.',
  redHigher: 'Rot muss höher sein als Gelb.',
  redColder: 'Rot muss kälter sein als Gelb.',
} as const

type Unit = { min: number; max: number; decimals: 0 | 1; range: string }

const TEMPERATURE: Unit = { min: -40, max: 50, decimals: 1, range: 'Erlaubt sind Werte von −40 bis 50 °C.' }
const PROBABILITY: Unit = { min: 0, max: 100, decimals: 0, range: 'Erlaubt sind Werte von 0 bis 100 %.' }
const AMOUNT: Unit = { min: 0, max: 200, decimals: 1, range: 'Erlaubt sind Werte von 0 bis 200 mm.' }
const WIND: Unit = { min: 0, max: 200, decimals: 0, range: 'Erlaubt sind Werte von 0 bis 200 km/h.' }

const NUMBER = /^-?\d+(\.\d+)?$/

/** One field: trimmed text → number, with the field's range and decimal places (AC-3, EC-7). */
function numberField(unit: Unit) {
  return z.string({ error: thresholdMessages.required }).transform((raw, ctx) => {
    const text = raw.trim().replace(/−/g, '-').replace(',', '.')
    if (text === '') {
      ctx.addIssue({ code: 'custom', message: thresholdMessages.required })
      return z.NEVER
    }
    if (!NUMBER.test(text)) {
      ctx.addIssue({ code: 'custom', message: thresholdMessages.notANumber })
      return z.NEVER
    }
    const value = Number(text)
    if (value < unit.min || value > unit.max) {
      ctx.addIssue({ code: 'custom', message: unit.range })
      return z.NEVER
    }
    const decimals = text.includes('.') ? text.split('.')[1].length : 0
    if (decimals > unit.decimals) {
      ctx.addIssue({
        code: 'custom',
        message: unit.decimals === 0 ? thresholdMessages.wholeNumber : thresholdMessages.oneDecimal,
      })
      return z.NEVER
    }
    // "-0" is plain zero.
    return value === 0 ? 0 : value
  })
}

/** Yellow strictly milder than red; the message sits at the red field (AC-3). */
const ORDER: { yellow: ThresholdKey; red: ThresholdKey; redIsLower: boolean }[] = [
  { yellow: 'maxTempYellow', red: 'maxTempRed', redIsLower: false },
  { yellow: 'minTempYellow', red: 'minTempRed', redIsLower: true },
  { yellow: 'precipProbYellow', red: 'precipProbRed', redIsLower: false },
  { yellow: 'precipSumYellow', red: 'precipSumRed', redIsLower: false },
  { yellow: 'windYellow', red: 'windRed', redIsLower: false },
]

export const thresholdsSchema = z
  .object({
    maxTempYellow: numberField(TEMPERATURE),
    maxTempRed: numberField(TEMPERATURE),
    minTempYellow: numberField(TEMPERATURE),
    minTempRed: numberField(TEMPERATURE),
    precipProbYellow: numberField(PROBABILITY),
    precipProbRed: numberField(PROBABILITY),
    precipSumYellow: numberField(AMOUNT),
    precipSumRed: numberField(AMOUNT),
    windYellow: numberField(WIND),
    windRed: numberField(WIND),
  })
  .superRefine((values, ctx) => {
    for (const { yellow, red, redIsLower } of ORDER) {
      const ok = redIsLower ? values[red] < values[yellow] : values[red] > values[yellow]
      if (!ok) {
        ctx.addIssue({
          code: 'custom',
          path: [red],
          message: redIsLower ? thresholdMessages.redColder : thresholdMessages.redHigher,
        })
      }
    }
  })

const inputFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1, useGrouping: false })

/** Saved or suggested numbers as form text, German decimal comma ("4,5"). */
export function toFormValues(values: Thresholds): ThresholdFormValues {
  return Object.fromEntries(THRESHOLD_KEYS.map((key) => [key, inputFormat.format(values[key])])) as ThresholdFormValues
}
