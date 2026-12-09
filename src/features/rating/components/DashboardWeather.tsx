'use client'
// Both cards of the overview: the PROJ-2 card fetches with loadForecastWithRating and reports each
// forecast state; the rating card shows exactly that state (AC-8, AC-11, EC-6). New limits trigger
// one reload, when a place is saved (AC-2).
import * as React from 'react'
import {
  LocationWeatherSection,
  type ForecastReport,
  type InitialLocation,
} from '@/features/weather/components/LocationWeatherSection'
import { loadForecastWithRating } from '../rating.actions'
import type { ForecastWithRating } from '../rating.server'
import { RatingCard, type InitialThresholds } from './RatingCard'

type Props = { initialLocation: InitialLocation; initialThresholds: InitialThresholds }

export function DashboardWeather({ initialLocation, initialThresholds }: Props) {
  const startsLoading = initialLocation.ok && initialLocation.location !== null
  const [report, setReport] = React.useState<ForecastReport<ForecastWithRating>>(
    startsLoading ? { kind: 'loading' } : { kind: 'idle' },
  )
  const [reload, setReload] = React.useState(0)

  function thresholdsSaved() {
    setReload((n) => n + 1)
    // A shown forecast implies a saved place: its reload starts now, so no old state in between.
    setReport((current) => (current.kind === 'ok' ? { kind: 'loading' } : current))
  }

  return (
    <div className="space-y-6">
      <LocationWeatherSection<ForecastWithRating>
        initial={initialLocation}
        loader={loadForecastWithRating}
        onForecastChange={setReport}
        reloadSignal={reload}
      />
      <RatingCard initial={initialThresholds} report={report} onThresholdsSaved={thresholdsSaved} />
    </div>
  )
}
