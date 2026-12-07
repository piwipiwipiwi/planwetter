'use client'
// Unexpected errors: a safe message without technical details (design.md → Fehler).
import { Button } from '@/components/ui/button'

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <h1 className="text-xl font-semibold">Etwas ist schiefgelaufen</h1>
      <p className="text-muted-foreground">Etwas ist schiefgelaufen. Bitte lade die Seite neu.</p>
      <Button variant="outline" onClick={() => reset()}>
        Erneut versuchen
      </Button>
    </main>
  )
}
