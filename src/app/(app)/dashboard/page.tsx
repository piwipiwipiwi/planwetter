// Overview (PROJ-1 AC-19 as refined on 2026-12-09): the header comes from the layout, the page keeps
// the screen-reader heading „Übersicht“. PROJ-2's place and forecast card and PROJ-3's rating card
// share one forecast state in DashboardWeather.
import type { Metadata } from 'next'
import { requireUser } from '@/features/auth/session'
import { DashboardWeather } from '@/features/rating/components/DashboardWeather'
import { getThresholds } from '@/features/rating/thresholds.data'
import { getSavedLocation } from '@/features/weather/location.data'

export const metadata: Metadata = { title: 'Übersicht · PlanWetter' }

export default async function DashboardPage() {
  const user = await requireUser()
  const [saved, limits] = await Promise.all([getSavedLocation(user.id), getThresholds(user.id)])
  return (
    <>
      <h1 className="sr-only">Übersicht</h1>
      <DashboardWeather
        initialLocation={saved.ok ? { ok: true, location: saved.location } : { ok: false }}
        initialThresholds={limits.ok ? { ok: true, thresholds: limits.thresholds } : { ok: false }}
      />
    </>
  )
}
