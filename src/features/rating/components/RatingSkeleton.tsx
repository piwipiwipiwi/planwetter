// Loading state of the rating card: three day rows, no colour (AC-11, EC-6).
import { Skeleton } from '@/components/ui/skeleton'

export function RatingSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">Bewertung wird geladen …</span>
      {[0, 1, 2].map((i) => (
        <div key={i} data-testid="rating-skeleton-day" className="space-y-2 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-4 w-64" />
        </div>
      ))}
    </div>
  )
}
