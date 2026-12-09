// PROJ-2 rules for the search term and a saved place — shared by the browser form and the server
// actions (AC-3, AC-21, EC-8). Pure: Zod only.
import { z } from 'zod'

export const QUERY_MIN = 2
export const QUERY_MAX = 100

export const searchMessages = {
  tooShort: `Bitte gib mindestens ${QUERY_MIN} Zeichen ein.`,
  tooLong: `Bitte gib höchstens ${QUERY_MAX} Zeichen ein.`,
} as const

/** Trimmed search term, 2 to 100 characters (AC-3). Special characters stay as they are (EC-8). */
export const searchQuerySchema = z
  .string({ error: searchMessages.tooShort })
  .trim()
  .min(QUERY_MIN, searchMessages.tooShort)
  .max(QUERY_MAX, searchMessages.tooLong)

export const searchFormSchema = z.object({ query: searchQuerySchema })
export type SearchFormValues = z.input<typeof searchFormSchema>

/** A saved place: exactly the fields of the data model, nothing else (AC-21). */
export const locationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  // Empty or missing region is stored as null.
  region: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((value) => (value ? value : null)),
  country: z.string().trim().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

export type SavedLocation = z.output<typeof locationSchema>

export function sameCoordinates(a: SavedLocation, b: SavedLocation): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude
}
