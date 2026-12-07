// Overview (AC-19). PROJ-2 and PROJ-3 replace the welcome card with their sections.
import type { Metadata } from 'next'
import { Card, CardContent } from '@/components/ui/card'

export const metadata: Metadata = { title: 'Übersicht · PlanWetter' }

export default function DashboardPage() {
  return (
    <>
      <h1 className="sr-only">Übersicht</h1>
      <Card>
        <CardContent className="p-6">
          <p>
            Willkommen bei PlanWetter. Hier planst du bald deinen Ort, die Vorhersage und deine persönliche
            Bewertung.
          </p>
        </CardContent>
      </Card>
    </>
  )
}
