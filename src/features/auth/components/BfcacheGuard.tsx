'use client'
// AC-17: a page restored from the browser's back/forward cache is shown without a new request.
// Reloading it sends the request through the proxy again, which redirects signed-out users.
import * as React from 'react'

export function BfcacheGuard() {
  React.useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])
  return null
}
