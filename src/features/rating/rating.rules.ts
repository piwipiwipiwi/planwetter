// PROJ-3 rating rule (AC-5 to AC-9, EC-1, EC-2). Pure: no clock, no randomness, no database — the
// same forecast and limits always give the same result. Time comes in as an input.
import type { ForecastDay } from '@/features/weather/forecast.schema'
import type { Thresholds } from './thresholds.schema'

export type Level = 'green' | 'yellow' | 'red'
export type RuleKey = 'maxTemp' | 'minTemp' | 'precipProb' | 'precipSum' | 'wind'
export type DayValues = Record<RuleKey, number>
export type Reason = { rule: RuleKey; level: Exclude<Level, 'green'>; value: number; limit: number }
export type RatedDay = { date: string; values: DayValues; level: Level; reasons: Reason[] }

/** Fixed rule order for reasons within one level. */
export const RULE_ORDER: readonly RuleKey[] = ['maxTemp', 'minTemp', 'precipProb', 'precipSum', 'wind']

export const ALL_WITHIN = 'Alle Werte liegen innerhalb deiner Grenzen.'

const LEVEL_WORD: Record<Level, string> = { green: 'Grün', yellow: 'Gelb', red: 'Rot' }
export const levelWord = (level: Level) => LEVEL_WORD[level]

/** Half away from zero, like the display; the small epsilon absorbs binary noise (49.95 → 50). */
function round(value: number, decimals: 0 | 1): number {
  const factor = decimals === 1 ? 10 : 1
  const rounded = (Math.sign(value) * Math.round(Math.abs(value) * factor + 1e-9)) / factor
  return rounded === 0 ? 0 : rounded
}

/** The five values as displayed: °C, mm and km/h to one decimal, % whole (design: Rundung vor dem Vergleich). */
export function displayedValues(day: ForecastDay): DayValues {
  return {
    maxTemp: round(day.temperatureMax, 1),
    minTemp: round(day.temperatureMin, 1),
    precipProb: round(day.precipitationProbability, 0),
    precipSum: round(day.precipitationSum, 1),
    wind: round(day.windSpeedMax, 1),
  }
}

const LIMITS: Record<RuleKey, { yellow: keyof Thresholds; red: keyof Thresholds; lower: boolean }> = {
  maxTemp: { yellow: 'maxTempYellow', red: 'maxTempRed', lower: false },
  minTemp: { yellow: 'minTempYellow', red: 'minTempRed', lower: true },
  precipProb: { yellow: 'precipProbYellow', red: 'precipProbRed', lower: false },
  precipSum: { yellow: 'precipSumYellow', red: 'precipSumRed', lower: false },
  wind: { yellow: 'windYellow', red: 'windRed', lower: false },
}

/** One rule; a value exactly on the limit counts as reached (AC-5, EC-1). */
function ruleReason(rule: RuleKey, value: number, thresholds: Thresholds): Reason | null {
  const { yellow, red, lower } = LIMITS[rule]
  const reached = (limit: number) => (lower ? value <= limit : value >= limit)
  if (reached(thresholds[red])) return { rule, level: 'red', value, limit: thresholds[red] }
  if (reached(thresholds[yellow])) return { rule, level: 'yellow', value, limit: thresholds[yellow] }
  return null
}

/** Day colour = worst rule; reasons red first, then yellow, each in rule order (AC-6, AC-7, EC-2). */
export function rateDay(day: ForecastDay, thresholds: Thresholds): RatedDay {
  const values = displayedValues(day)
  const found = RULE_ORDER.map((rule) => ruleReason(rule, values[rule], thresholds)).filter((r): r is Reason => r !== null)
  const reasons = [...found.filter((r) => r.level === 'red'), ...found.filter((r) => r.level === 'yellow')]
  const level: Level = reasons[0]?.level ?? 'green'
  return { date: day.date, values, level, reasons }
}

export function rateForecast(days: readonly ForecastDay[], thresholds: Thresholds): RatedDay[] {
  return days.map((day) => rateDay(day, thresholds))
}

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const fmt = (value: number) => number.format(value)

const RULE_TEXT: Record<RuleKey, { name: string; unit: string; lower: boolean }> = {
  maxTemp: { name: 'Höchsttemperatur', unit: '°C', lower: false },
  minTemp: { name: 'Tiefsttemperatur', unit: '°C', lower: true },
  precipProb: { name: 'Niederschlagswahrscheinlichkeit', unit: '%', lower: false },
  precipSum: { name: 'Niederschlagsmenge', unit: 'mm', lower: false },
  wind: { name: 'Wind', unit: 'km/h', lower: false },
}

/** "Rot: Wind 52 km/h, kritisch ab 50 km/h" / "Gelb: Tiefsttemperatur 4 °C, beachtenswert bei 5 °C oder kälter" (AC-7). */
export function reasonText(reason: Reason): string {
  const { name, unit, lower } = RULE_TEXT[reason.rule]
  const stage = reason.level === 'red' ? 'kritisch' : 'beachtenswert'
  const limit = lower ? `${stage} bei ${fmt(reason.limit)} ${unit} oder kälter` : `${stage} ab ${fmt(reason.limit)} ${unit}`
  return `${levelWord(reason.level)}: ${name} ${fmt(reason.value)} ${unit}, ${limit}`
}

/** "Mi. 9.12. um 08:45" in the given time zone; the browser passes none and gets its own. */
function dateAndTime(iso: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).formatToParts(new Date(iso))
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  const weekday = part('weekday').replace(/\.?$/, '.')
  return `${weekday} ${part('day')}.${part('month')}. um ${part('hour')}:${part('minute')}`
}

/** "Geprüft am Mi. 9.12. um 08:45" (AC-8). */
export function checkedLine(checkedAt: string, timeZone?: string): string {
  return `Geprüft am ${dateAndTime(checkedAt, timeZone)}`
}

/** "Keine aktuelle Bewertung möglich. Letzte Prüfung: Mi. 9.12. um 08:45 für Neukirchen" (AC-9). */
export function lastCheckHint(summary: { checkedAt: string; name: string }, timeZone?: string): string {
  return `Keine aktuelle Bewertung möglich. Letzte Prüfung: ${dateAndTime(summary.checkedAt, timeZone)} für ${summary.name}`
}
