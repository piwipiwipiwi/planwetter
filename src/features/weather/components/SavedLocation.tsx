'use client'
// The saved place line: name, „Region, Land“, „Ort ändern“ and „Ort entfernen“ (AC-5, AC-6).
import * as React from 'react'
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { placeDetail } from '../forecast.rules'
import type { SavedLocation as Place } from '../location.schema'
import { RemoveLocationDialog } from './RemoveLocationDialog'

type Props = {
  location: Place
  /** True while the search is open from „Ort ändern“; the button is hidden then. */
  changing: boolean
  onChange: () => void
  onRemove: () => Promise<void>
}

export function SavedLocation({ location, changing, onChange, onRemove }: Props) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2">
        <MapPin className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <div>
          <p className="font-medium">{location.name}</p>
          <p className="text-sm text-muted-foreground">{placeDetail(location)}</p>
        </div>
      </div>
      <div className="flex gap-2">
        {!changing && (
          <Button type="button" variant="outline" onClick={onChange}>
            Ort ändern
          </Button>
        )}
        <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)}>
          Ort entfernen
        </Button>
      </div>
      <RemoveLocationDialog open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={onRemove} />
    </div>
  )
}
