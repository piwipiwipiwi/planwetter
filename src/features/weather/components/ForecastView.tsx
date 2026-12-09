// Three days with source, licence and fetch time (AC-8, AC-9, AC-10, AC-11). The time shows in the
// browser's time zone; the day labels come from the date at the location.
import { CloudRain, RefreshCw, Thermometer, Wind } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  dayLabel,
  formatFetchedTime,
  formatPrecipitation,
  formatTemperature,
  formatWind,
  type Forecast,
} from '../forecast.rules'

type Props = {
  forecast: Forecast
  onRefresh: () => void
  refreshing?: boolean
  /** Only for tests; the browser uses its own time zone. */
  timeZone?: string
}

const linkClass = 'text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm'

export function ForecastView({ forecast, onRefresh, refreshing = false, timeZone }: Props) {
  return (
    <div className="space-y-3">
      <ul aria-label="Vorhersage für drei Tage" className="grid gap-3 md:grid-cols-3">
        {forecast.days.map((day, index) => (
          <li key={day.date} className="space-y-2 rounded-lg border p-4">
            <p className="font-medium">{dayLabel(day.date, index)}</p>
            <dl className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <Thermometer className="h-4 w-4 text-muted-foreground" aria-hidden />
                <dt className="sr-only">Temperatur</dt>
                <dd>{formatTemperature(day.temperatureMin, day.temperatureMax)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <CloudRain className="h-4 w-4 text-muted-foreground" aria-hidden />
                <dt className="sr-only">Niederschlag</dt>
                <dd>{formatPrecipitation(day.precipitationProbability, day.precipitationSum)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Wind className="h-4 w-4 text-muted-foreground" aria-hidden />
                <dt className="sr-only">Wind</dt>
                <dd>{formatWind(day.windSpeedMax)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          Wetterdaten:{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className={linkClass}>
            Open-Meteo.com
          </a>{' '}
          · Lizenz:{' '}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            CC BY 4.0
          </a>{' '}
          · abgerufen um <time dateTime={forecast.fetchedAt}>{formatFetchedTime(forecast.fetchedAt, timeZone)}</time>
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          Aktualisieren
        </Button>
      </div>
    </div>
  )
}
