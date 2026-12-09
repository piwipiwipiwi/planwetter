'use client'
// „Deine Bewertung“ (AC-1, AC-2, AC-4, AC-8 to AC-11, EC-5, EC-6, EC-8, EC-9). The card only knows the
// current forecast state of the PROJ-2 card: an error, a removed place or a running fetch never
// leaves an old traffic light on screen. Without saved limits nothing is rated, not even with the
// suggested values.
import * as React from 'react'
import { Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { messages } from '@/features/weather/forecast.rules'
import type { ForecastReport } from '@/features/weather/components/LocationWeatherSection'
import { lastCheckHint } from '../rating.rules'
import type { ForecastWithRating } from '../rating.server'
import { THRESHOLD_DEFAULTS, type Thresholds } from '../thresholds.schema'
import { RatingDays } from './RatingDays'
import { RatingSkeleton } from './RatingSkeleton'
import { ThresholdDialog } from './ThresholdDialog'
import { ThresholdForm } from './ThresholdForm'

export const cardMessages = {
  noThresholds: 'Lege zuerst deine Grenzwerte fest, dann bewertet PlanWetter die Vorhersage.',
  noLocation: 'Speichere zuerst einen Ort, dann bewertet PlanWetter die Vorhersage.',
  noRating: 'Keine aktuelle Bewertung möglich.',
  checkNotSaved: 'Die Prüfung konnte nicht gespeichert werden.',
} as const

/** The saved limits as the server read them for this page view; ok: false means the read failed. */
export type InitialThresholds = { ok: true; thresholds: Thresholds | null } | { ok: false }

type Props = {
  initial: InitialThresholds
  report: ForecastReport<ForecastWithRating>
  /** After a successful save, so the forecast can be rated again. */
  onThresholdsSaved: () => void
  /** Only for tests; the browser uses its own time zone. */
  timeZone?: string
}

const ratingOf = (result: unknown) => (result as Partial<ForecastWithRating>).rating

export function RatingCard({ initial, report, onThresholdsSaved, timeZone }: Props) {
  const [thresholds, setThresholds] = React.useState<Thresholds | null>(initial.ok ? initial.thresholds : null)
  const [readFailed, setReadFailed] = React.useState(!initial.ok)
  const [editing, setEditing] = React.useState(false)

  // Shown once per rated answer whose check could not be stored (design → Fehlerarten).
  React.useEffect(() => {
    if (report.kind !== 'ok') return
    const rating = report.result.rating
    if (rating.status === 'ok' && !rating.saved) toast.error(cardMessages.checkNotSaved)
  }, [report])

  function saved(values: Thresholds) {
    setThresholds(values)
    setReadFailed(false)
    onThresholdsSaved()
  }

  function body() {
    if (readFailed) return <p className="text-muted-foreground">{messages.storageFailed}</p>
    if (!thresholds) {
      return (
        <div className="space-y-4">
          <p>{cardMessages.noThresholds}</p>
          <ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={saved} />
        </div>
      )
    }
    if (report.kind === 'idle') return <p>{cardMessages.noLocation}</p>
    if (report.kind === 'loading') return <RatingSkeleton />
    if (report.kind === 'error') {
      // Colourless hint about the last check, never its traffic light (AC-9).
      const rating = ratingOf(report.result)
      const summary = rating?.status === 'unavailable' ? rating.summary : null
      return <p className="text-muted-foreground">{summary ? lastCheckHint(summary, timeZone) : cardMessages.noRating}</p>
    }
    const rating = report.result.rating
    if (rating.status === 'ok') return <RatingDays days={rating.days} checkedAt={rating.checkedAt} timeZone={timeZone} />
    // Rated before the new limits arrived: the reload is on its way.
    if (rating.status === 'no_thresholds') return <RatingSkeleton />
    return <p className="text-muted-foreground">{cardMessages.noRating}</p>
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <h2 className="text-lg font-semibold leading-none tracking-tight">Deine Bewertung</h2>
        {thresholds && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" aria-hidden />
            Grenzwerte bearbeiten
          </Button>
        )}
      </CardHeader>
      <CardContent>{body()}</CardContent>
      {thresholds && <ThresholdDialog open={editing} onOpenChange={setEditing} thresholds={thresholds} onSaved={saved} />}
    </Card>
  )
}
