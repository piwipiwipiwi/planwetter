// Overview (PROJ-1 AC-19 as refined on 2026-12-09): the header comes from the layout, the page keeps
// the screen-reader heading „Übersicht“, and the PROJ-2 section replaces the old welcome card.
import type { Metadata } from 'next'
import { requireUser } from '@/features/auth/session'
import { LocationWeatherSection } from '@/features/weather/components/LocationWeatherSection'
import { getSavedLocation } from '@/features/weather/location.data'

export const metadata: Metadata = { title: 'Übersicht · PlanWetter' }

export default async function DashboardPage() {
  const user = await requireUser()
  const saved = await getSavedLocation(user.id)
  return (
    <>
      <h1 className="sr-only">Übersicht</h1>
      <LocationWeatherSection initial={saved.ok ? { ok: true, location: saved.location } : { ok: false }} />
    </>
  )
}
