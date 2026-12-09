'use client'
// Limits form (AC-1 to AC-4, EC-4, EC-7). Text fields with a decimal keyboard so comma and minus can
// be typed; checked in the browser with the shared schema and again on the server. The raw text
// goes to the server, never the browser's numbers. One save at a time, also on a double click.
import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { saveThresholdsAction } from '../rating.actions'
import {
  thresholdsSchema,
  toFormValues,
  type ThresholdFormValues,
  type ThresholdKey,
  type Thresholds,
} from '../thresholds.schema'

export const formMessages = {
  saved: 'Grenzwerte gespeichert',
  failed: 'Das hat gerade nicht geklappt. Bitte versuche es erneut.',
} as const

type Row = { name: string; unit: string; yellow: ThresholdKey; red: ThresholdKey; colder?: boolean }

const ROWS: Row[] = [
  { name: 'Höchsttemperatur', unit: '°C', yellow: 'maxTempYellow', red: 'maxTempRed' },
  { name: 'Tiefsttemperatur', unit: '°C', yellow: 'minTempYellow', red: 'minTempRed', colder: true },
  { name: 'Niederschlagswahrscheinlichkeit', unit: '%', yellow: 'precipProbYellow', red: 'precipProbRed' },
  { name: 'Niederschlagsmenge', unit: 'mm', yellow: 'precipSumYellow', red: 'precipSumRed' },
  { name: 'Wind', unit: 'km/h', yellow: 'windYellow', red: 'windRed' },
]

const WIND_HINT = 'Höchste Windgeschwindigkeit des Tages in 10 m Höhe, derselbe Wert wie „bis … km/h“ in der Vorhersage.'

type Props = {
  /** Saved limits, or the suggestions for a user without saved limits (AC-1, AC-4). */
  initial: Thresholds
  /** Called with the stored values after a successful save (AC-2). */
  onSaved: (thresholds: Thresholds) => void
}

export function ThresholdForm({ initial, onSaved }: Props) {
  const [saving, setSaving] = React.useState(false)
  const busy = React.useRef(false)
  // The resolver only validates here; the raw text is what goes to the server, so the form keeps
  // its text type (shadcn's FormField has no slot for a transformed output type).
  const form = useForm<ThresholdFormValues>({
    resolver: zodResolver(thresholdsSchema) as unknown as Resolver<ThresholdFormValues>,
    defaultValues: toFormValues(initial),
  })

  async function submit() {
    if (busy.current) return // EC-4: a second click while saving does nothing
    busy.current = true
    setSaving(true)
    try {
      const result = await saveThresholdsAction(form.getValues())
      if (result.ok) {
        toast(formMessages.saved)
        onSaved(result.thresholds)
      } else if (result.code === 'invalid_input') {
        for (const [key, message] of Object.entries(result.fieldErrors)) {
          form.setError(key as ThresholdKey, { message })
        }
      } else {
        toast.error(formMessages.failed)
      }
    } catch {
      toast.error(formMessages.failed)
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  function field(row: Row, key: ThresholdKey, stage: 'beachtenswert' | 'kritisch') {
    const before = row.colder ? `${stage} bei` : `${stage} ab`
    const after = row.colder ? `${row.unit} oder kälter` : row.unit
    return (
      <FormField
        control={form.control}
        name={key}
        render={({ field: input }) => (
          <FormItem className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <FormLabel className="shrink-0 font-normal">{before}</FormLabel>
              <FormControl>
                <Input
                  inputMode="decimal"
                  autoComplete="off"
                  className="w-24"
                  aria-label={`${row.name}: ${before} … ${after}`}
                  disabled={saving}
                  {...input}
                />
              </FormControl>
              <span className="shrink-0 text-sm text-muted-foreground">{after}</span>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
    )
  }

  return (
    <Form {...form}>
      <form method="post" noValidate onSubmit={(event) => void form.handleSubmit(submit)(event)} className="space-y-4">
        {ROWS.map((row) => (
          <fieldset key={row.name} className="space-y-2">
            <legend className="text-sm font-medium">{row.name}</legend>
            {row.yellow === 'windYellow' && <p className="text-xs text-muted-foreground">{WIND_HINT}</p>}
            <div className="flex flex-col gap-2 sm:flex-row">
              {field(row, row.yellow, 'beachtenswert')}
              {field(row, row.red, 'kritisch')}
            </div>
          </fieldset>
        ))}
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Grenzwerte speichern
        </Button>
      </form>
    </Form>
  )
}
