'use client'
// Confirmation before the account is deleted (AC-22, EC-6). Cancelling or closing changes
// nothing. The dialog stays open while the request runs and shows the failure message if the
// deletion did not go through; on success the server action redirects to the login page.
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
import { deleteAccount } from '../auth.actions'
import { messages } from '../auth.rules'

type Props = { open: boolean; onOpenChange: (open: boolean) => void }

export function DeleteAccountDialog({ open, onOpenChange }: Props) {
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  function handleOpenChange(next: boolean) {
    if (pending) return
    if (!next) setError(null)
    onOpenChange(next)
  }

  async function confirm(event: React.MouseEvent) {
    event.preventDefault() // keep the dialog open until the result is known
    setPending(true)
    setError(null)
    try {
      const result = await deleteAccount()
      if (result && !result.ok) setError(result.message)
    } catch {
      setError(messages.deleteFailed)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Konto löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            Dein Konto und alle deine Daten werden sofort gelöscht. Das kann nicht rückgängig gemacht werden.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirm}
            disabled={pending}
            className={buttonVariants({ variant: 'destructive' })}
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Konto endgültig löschen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
