'use client'
// „Ort & Vorhersage“ on the overview (AC-1, AC-5 to AC-7, AC-11, AC-14, EC-1, EC-3, EC-6, EC-7).
// One forecast state only: an error replaces old values completely (AC-14). Every fetch gets a
// running number; only the newest answer is shown, and it always belongs to the place shown (EC-3).
// Optional inputs for a neighbouring card (PROJ-3): another loader with the same result plus extra
// fields, a report of every forecast state change (dropped late answers are never reported) and a
// reload signal. Without them the section behaves exactly as before. Imports nothing from rating.
import * as React from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { forecastErrorMessage, messages, type Forecast, type ForecastResult } from '../forecast.rules'
import type { SavedLocation as Place } from '../location.schema'
import { loadForecast, removeLocation, saveSelectedLocation } from '../weather.actions'
import { ForecastError } from './ForecastError'
import { ForecastSkeleton } from './ForecastSkeleton'
import { ForecastView } from './ForecastView'
import { LocationSearch } from './LocationSearch'
import { SavedLocation } from './SavedLocation'

/** The saved place as the server read it for this page view; ok: false means the database failed. */
export type InitialLocation = { ok: true; location: Place | null } | { ok: false }

type ForecastState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; forecast: Forecast }
  | { kind: 'error'; message: string }

/** What the section reports on every forecast state change; ok and error carry the full result. */
export type ForecastReport<R extends ForecastResult = ForecastResult> =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; result: R }
  | { kind: 'error'; result: R | ForecastResult }

type Props<R extends ForecastResult> = {
  initial: InitialLocation
  /** Called instead of loadForecast; returns at least the same result. */
  loader?: () => Promise<R>
  onForecastChange?: (report: ForecastReport<R>) => void
  /** Each increase reloads like „Aktualisieren“, when a place is saved. */
  reloadSignal?: number
}

const samePlace = (a: Place, b: Place) => a.latitude === b.latitude && a.longitude === b.longitude

export function LocationWeatherSection<R extends ForecastResult = ForecastResult>({
  initial,
  loader,
  onForecastChange,
  reloadSignal,
}: Props<R>) {
  const initialLocation = initial.ok ? initial.location : null
  const [location, setLocation] = React.useState<Place | null>(initialLocation)
  const [loadFailed, setLoadFailed] = React.useState(!initial.ok)
  const [changing, setChanging] = React.useState(false)
  const [forecast, setForecastState] = React.useState<ForecastState>(initialLocation ? { kind: 'loading' } : { kind: 'idle' })
  const latestRequest = React.useRef(0)
  const shownPlace = React.useRef<Place | null>(initialLocation)
  const report = React.useRef(onForecastChange)
  const load = React.useRef(loader)
  React.useEffect(() => {
    report.current = onForecastChange
    load.current = loader
  })

  // Every state change goes through here, so the report never misses one.
  const setForecast = React.useCallback((state: ForecastState, result?: R | ForecastResult) => {
    setForecastState(state)
    const notify = report.current
    if (!notify) return
    if (state.kind === 'ok') notify({ kind: 'ok', result: result as R })
    else if (state.kind === 'error') notify({ kind: 'error', result: result ?? { ok: false, code: 'storage_failed' } })
    else notify({ kind: state.kind })
  }, [])

  const showPlace = React.useCallback((place: Place | null) => {
    shownPlace.current = place
    setLocation(place)
  }, [])

  // Applies one fetch result, unless a newer fetch or a removal came after it (EC-3).
  const applyResult = React.useCallback(
    (request: number, result: R | ForecastResult) => {
      if (request !== latestRequest.current) return
      if (result.ok) {
        // The server read the saved place itself; if another tab changed it, show that place (EC-2).
        const current = shownPlace.current
        if (!current || !samePlace(current, result.forecast.location)) showPlace(result.forecast.location)
        setLoadFailed(false)
        setForecast({ kind: 'ok', forecast: result.forecast }, result)
      } else if (result.code === 'no_location') {
        // Removed in another tab (EC-7): back to the empty state.
        showPlace(null)
        setLoadFailed(false)
        setChanging(false)
        setForecast({ kind: 'idle' })
      } else {
        setForecast({ kind: 'error', message: forecastErrorMessage(result.code) }, result)
      }
    },
    [showPlace, setForecast],
  )

  const startFetch = React.useCallback(() => {
    const request = ++latestRequest.current
    const fetchForecast: () => Promise<R | ForecastResult> = load.current ?? loadForecast
    fetchForecast()
      .catch((): ForecastResult => ({ ok: false, code: 'unavailable' }))
      .then((result) => applyResult(request, result))
  }, [applyResult])

  const refresh = React.useCallback(() => {
    setForecast({ kind: 'loading' })
    startFetch()
  }, [startFetch, setForecast])

  // AC-7: fetch once when the section first shows a saved place (the state starts as „loading“).
  React.useEffect(() => {
    // Tell a listener the starting state; a failed place read is an error, not „no place“.
    const notify = report.current
    if (notify) {
      if (!initial.ok) notify({ kind: 'error', result: { ok: false, code: 'storage_failed' } })
      else notify(initialLocation ? { kind: 'loading' } : { kind: 'idle' })
    }
    if (initialLocation) startFetch()
    // Only on mount: later fetches start from save, refresh and retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reload signal from outside: like „Aktualisieren“, only with a saved place.
  const lastSignal = React.useRef(reloadSignal)
  React.useEffect(() => {
    if (reloadSignal === lastSignal.current) return
    lastSignal.current = reloadSignal
    if (shownPlace.current) refresh()
  }, [reloadSignal, refresh])

  async function save(hit: Place) {
    let result
    try {
      result = await saveSelectedLocation(hit)
    } catch {
      result = { ok: false as const }
    }
    if (!result.ok) {
      toast.error(messages.storageFailed)
      return
    }
    showPlace(result.location)
    setLoadFailed(false)
    setChanging(false)
    toast('Ort gespeichert') // also when it was the same place (EC-6)
    refresh() // AC-5, AC-7
  }

  async function remove() {
    let result
    try {
      result = await removeLocation()
    } catch {
      result = { ok: false as const }
    }
    if (!result.ok) {
      toast.error(messages.storageFailed)
      return
    }
    latestRequest.current++ // drop any fetch still running for the removed place
    showPlace(null)
    setChanging(false)
    setForecast({ kind: 'idle' })
    toast('Ort entfernt')
  }

  const fetching = forecast.kind === 'loading'

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold leading-none tracking-tight">Ort &amp; Vorhersage</h2>
      </CardHeader>
      <CardContent className="space-y-6">
        {loadFailed && !location ? (
          // A database failure must not look like „no place“.
          forecast.kind === 'loading' ? (
            <ForecastSkeleton />
          ) : (
            <ForecastError message={messages.storageFailed} onRetry={refresh} />
          )
        ) : !location ? (
          <div className="space-y-4">
            <p>Noch kein Ort gespeichert.</p>
            <LocationSearch onSelect={save} />
          </div>
        ) : (
          <>
            <SavedLocation location={location} changing={changing} onChange={() => setChanging(true)} onRemove={remove} />
            {changing && <LocationSearch onSelect={save} onCancel={() => setChanging(false)} />}
            <section aria-label="Vorhersage" className="space-y-3">
              {forecast.kind === 'loading' && <ForecastSkeleton />}
              {forecast.kind === 'error' && <ForecastError message={forecast.message} onRetry={refresh} retrying={fetching} />}
              {forecast.kind === 'ok' && <ForecastView forecast={forecast.forecast} onRefresh={refresh} refreshing={fetching} />}
            </section>
          </>
        )}
      </CardContent>
    </Card>
  )
}
