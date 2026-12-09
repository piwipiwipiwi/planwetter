'use client'
// Place search (AC-1 to AC-4, AC-15, AC-16, EC-1, EC-8, EC-9). The search runs as a server action; the
// form posts nothing natively. While searching or saving, the buttons and hits are locked.
// Place names are rendered as text only.
import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, MapPin } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { searchLocations } from '../weather.actions'
import { hitLabels, messages } from '../forecast.rules'
import type { SearchHit } from '../forecast.schema'
import { searchFormSchema, type SavedLocation, type SearchFormValues } from '../location.schema'

type Props = {
  /** Saves the chosen hit; the hits stay locked until it settles (EC-1). */
  onSelect: (location: SavedLocation) => Promise<void>
  /** Shown as „Abbrechen“ when the search was opened from „Ort ändern“. */
  onCancel?: () => void
}

type View = { kind: 'idle' } | { kind: 'hits'; hits: SearchHit[]; labels: string[] } | { kind: 'empty' } | { kind: 'error'; message: string }

export function LocationSearch({ onSelect, onCancel }: Props) {
  const [view, setView] = React.useState<View>({ kind: 'idle' })
  const [searching, setSearching] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [lastQuery, setLastQuery] = React.useState('')
  const form = useForm<SearchFormValues>({ resolver: zodResolver(searchFormSchema), defaultValues: { query: '' } })

  async function run(query: string) {
    if (searching) return
    setLastQuery(query)
    setSearching(true)
    try {
      const result = await searchLocations(query)
      if (result.ok) setView({ kind: 'hits', hits: result.hits, labels: hitLabels(result.hits) })
      else if (result.code === 'invalid_input') {
        setView({ kind: 'idle' })
        form.setError('query', { message: result.message })
      } else if (result.code === 'no_results') setView({ kind: 'empty' })
      else setView({ kind: 'error', message: result.message })
    } catch {
      setView({ kind: 'error', message: messages.searchFailed })
    } finally {
      setSearching(false)
    }
  }

  async function select(hit: SearchHit) {
    if (saving) return
    setSaving(true)
    try {
      await onSelect(hit)
    } finally {
      setSaving(false)
    }
  }

  const locked = searching || saving

  return (
    <div className="space-y-4">
      <Form {...form}>
        <form
          method="post"
          noValidate
          onSubmit={form.handleSubmit((values) => run(values.query))}
          className="flex flex-col gap-2 sm:flex-row sm:items-start"
        >
          <FormField
            control={form.control}
            name="query"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Ort suchen</FormLabel>
                <FormControl>
                  <Input placeholder="z. B. Bad Tölz" autoComplete="off" disabled={locked} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex gap-2 sm:mt-[1.375rem]">
            <Button type="submit" disabled={locked}>
              {searching && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Suchen
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
                Abbrechen
              </Button>
            )}
          </div>
        </form>
      </Form>

      {view.kind === 'hits' && (
        <ul aria-label="Treffer" className="space-y-2">
          {view.hits.map((hit, i) => (
            <li key={`${i}:${hit.latitude},${hit.longitude}`}>
              <Button
                type="button"
                variant="outline"
                className="h-auto w-full justify-start whitespace-normal py-2 text-left"
                disabled={locked}
                onClick={() => select(hit)}
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                <span>{view.labels[i]}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      {view.kind === 'empty' && (
        <p role="status" className="text-sm text-muted-foreground">
          {messages.noResults}
        </p>
      )}

      {view.kind === 'error' && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>{view.message}</span>
            <Button type="button" variant="outline" size="sm" disabled={locked} onClick={() => run(lastQuery)}>
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
