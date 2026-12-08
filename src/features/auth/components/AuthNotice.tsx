'use client'
// Shows the notice from the ?notice= query (AC-17, AC-18, AC-22) once as a toast, then removes
// the query so a reload does not show it again. Only the fixed texts from auth.rules reach here.
import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'

export function AuthNotice({ message }: { message: string | null }) {
  const router = useRouter()
  const pathname = usePathname()
  const shown = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!message || shown.current === message) return
    shown.current = message
    toast(message)
    router.replace(pathname, { scroll: false })
  }, [message, pathname, router])

  return null
}
