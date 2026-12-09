// Error state: fixed message and „Erneut versuchen“, never any forecast values (AC-12 to AC-14, AC-16).
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

type Props = { message: string; onRetry: () => void; retrying?: boolean }

export function ForecastError({ message, onRetry, retrying = false }: Props) {
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle className="h-4 w-4" aria-hidden />
      <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
          Erneut versuchen
        </Button>
      </AlertDescription>
    </Alert>
  )
}
