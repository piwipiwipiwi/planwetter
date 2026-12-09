// The rating for three days (AC-6, AC-7, AC-8): per day a badge with colour, icon AND word, then the
// reasons (red before yellow) or the all-clear sentence. The check time shows in the browser's time
// zone; the day labels come from the date at the location, like the forecast.
import { AlertTriangle, CheckCircle2, OctagonAlert, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { dayLabel } from '@/features/weather/forecast.rules'
import { ALL_WITHIN, checkedLine, levelWord, reasonText, type Level, type RatedDay } from '../rating.rules'

const LEVEL_STYLE: Record<Level, { className: string; icon: LucideIcon }> = {
  green: { className: 'bg-status-green-bg text-status-green border-status-green-dot', icon: CheckCircle2 },
  yellow: { className: 'bg-status-yellow-bg text-status-yellow border-status-yellow-dot', icon: AlertTriangle },
  red: { className: 'bg-status-red-bg text-status-red border-status-red-dot', icon: OctagonAlert },
}

export function LevelBadge({ level }: { level: Level }) {
  const { className, icon: Icon } = LEVEL_STYLE[level]
  return (
    <span
      data-level={level}
      className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', className)}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {levelWord(level)}
    </span>
  )
}

type Props = {
  days: RatedDay[]
  checkedAt: string
  /** Only for tests; the browser uses its own time zone. */
  timeZone?: string
}

export function RatingDays({ days, checkedAt, timeZone }: Props) {
  return (
    <div className="space-y-3">
      <ul aria-label="Bewertung für drei Tage" className="space-y-3">
        {days.map((day, index) => {
          const label = dayLabel(day.date, index)
          return (
            <li key={day.date} aria-label={`${label}: ${levelWord(day.level)}`} className="space-y-2 rounded-lg border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{label}</p>
                <LevelBadge level={day.level} />
              </div>
              {day.reasons.length === 0 ? (
                <p className="text-sm text-muted-foreground">{ALL_WITHIN}</p>
              ) : (
                <ul aria-label={`Gründe für ${label}`} className="list-disc space-y-1 pl-5 text-sm">
                  {day.reasons.map((reason) => (
                    <li key={`${reason.level}-${reason.rule}`}>{reasonText(reason)}</li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-sm text-muted-foreground">{checkedLine(checkedAt, timeZone)}</p>
    </div>
  )
}
