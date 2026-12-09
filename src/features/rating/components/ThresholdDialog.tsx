'use client'
// „Grenzwerte bearbeiten“ (AC-4): the form with the saved values. Closing without saving changes
// nothing; the form starts fresh from the saved values each time the dialog opens.
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Thresholds } from '../thresholds.schema'
import { ThresholdForm } from './ThresholdForm'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  thresholds: Thresholds
  onSaved: (thresholds: Thresholds) => void
}

export function ThresholdDialog({ open, onOpenChange, thresholds, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Grenzwerte bearbeiten</DialogTitle>
          <DialogDescription>Ab welchen Werten soll PlanWetter einen Tag gelb oder rot bewerten?</DialogDescription>
        </DialogHeader>
        {open && (
          <ThresholdForm
            initial={thresholds}
            onSaved={(saved) => {
              onSaved(saved)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
