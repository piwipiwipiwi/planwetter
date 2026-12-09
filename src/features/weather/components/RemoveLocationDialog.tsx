'use client'
// Confirmation before the saved place is removed (AC-6, EC-1, EC-5). Cancelling changes nothing;
// while the removal runs, both buttons are locked and the dialog stays open.
import * as React from 'react'
import { Loader2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { buttonVariants } from '@/components/ui/button'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Removes the place and shows the toast; the dialog closes when it settles. */
  onConfirm: () => Promise<void>
}

export function RemoveLocationDialog({ open, onOpenChange, onConfirm }: Props) {
  const [pending, setPending] = React.useState(false)

  async function confirm(event: React.MouseEvent) {
    event.preventDefault() // keep the dialog open until the result is known
    if (pending) return
    setPending(true)
    try {
      await onConfirm()
    } finally {
      setPending(false)
      onOpenChange(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ort entfernen?</AlertDialogTitle>
          <AlertDialogDescription>
            Dein gespeicherter Ort wird gelöscht. Du kannst danach jederzeit einen neuen Ort suchen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Abbrechen</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} disabled={pending} className={buttonVariants({ variant: 'destructive' })}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Ort entfernen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
