'use client'
// Header of the signed-in app shell (AC-17, AC-19, AC-22; docs/app-shell.md): app name on the
// left, account menu (email as trigger, "Konto löschen") and "Abmelden" on the right.
// Signing out is a plain form post to the server action, so it works without JavaScript too.
import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { signOut } from '../auth.actions'
import { DeleteAccountDialog } from './DeleteAccountDialog'

export function AppHeader({ email }: { email: string }) {
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4">
        <span className="text-lg font-semibold">PlanWetter</span>
        <div className="flex min-w-0 items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="min-w-0 gap-1" aria-label={`Konto-Menü für ${email}`}>
                <span className="truncate">{email}</span>
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setDeleteOpen(true)}
              >
                Konto löschen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Abmelden
            </Button>
          </form>
        </div>
      </div>
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </header>
  )
}
