// Loading state with three day rows instead of values (AC-7, AC-11).
import { Skeleton } from '@/components/ui/skeleton'

export function ForecastSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-3 md:grid-cols-3">
      <span className="sr-only">Vorhersage wird geladen …</span>
      {[0, 1, 2].map((i) => (
        <div key={i} data-testid="forecast-skeleton-day" className="space-y-2 rounded-lg border p-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}
