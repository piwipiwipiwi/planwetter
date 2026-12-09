import { locationSchema, searchFormSchema, searchMessages, searchQuerySchema } from './location.schema'

const place = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }

function firstMessage(value: unknown) {
  const result = searchQuerySchema.safeParse(value)
  return result.success ? null : result.error.issues[0].message
}

describe('searchQuerySchema (AC-3, EC-8)', () => {
  it('accepts 2 and 100 characters, trimmed', () => {
    expect(searchQuerySchema.parse('  Ulm  ')).toBe('Ulm')
    expect(searchQuerySchema.parse('ab')).toBe('ab')
    expect(searchQuerySchema.parse('a'.repeat(100))).toHaveLength(100)
  })

  it('rejects fewer than 2 characters after trimming', () => {
    expect(firstMessage('')).toBe('Bitte gib mindestens 2 Zeichen ein.')
    expect(firstMessage('   a   ')).toBe(searchMessages.tooShort)
    expect(firstMessage(undefined)).toBe(searchMessages.tooShort)
  })

  it('rejects more than 100 characters', () => {
    expect(firstMessage('a'.repeat(101))).toBe('Bitte gib höchstens 100 Zeichen ein.')
  })

  it.each(['Frankfurt (Oder)', "L'Aquila", 'Bad Tölz', 'São Paulo'])('keeps special characters: %s', (q) => {
    expect(searchQuerySchema.parse(q)).toBe(q)
  })

  it('validates the form object', () => {
    expect(searchFormSchema.safeParse({ query: 'Kiel' }).success).toBe(true)
    expect(searchFormSchema.safeParse({ query: 'K' }).success).toBe(false)
  })
})

describe('locationSchema (AC-21)', () => {
  it('accepts a complete place and keeps only the model fields', () => {
    expect(locationSchema.parse({ ...place, population: 1, query: 'Ber' })).toEqual(place)
  })

  it('drops the district of a search hit, which is shown but never stored (AC-21)', () => {
    const saved = locationSchema.parse({ ...place, district: 'Kreis Ostholstein' })
    expect(saved).toEqual(place)
    expect(saved).not.toHaveProperty('district')
  })

  it('stores a missing or empty region as null', () => {
    expect(locationSchema.parse({ ...place, region: undefined }).region).toBeNull()
    expect(locationSchema.parse({ ...place, region: '  ' }).region).toBeNull()
  })

  it.each([
    ['name empty', { name: '' }],
    ['name too long', { name: 'x'.repeat(201) }],
    ['region too long', { region: 'x'.repeat(201) }],
    ['country empty', { country: '' }],
    ['country too long', { country: 'x'.repeat(101) }],
    ['latitude above 90', { latitude: 90.0001 }],
    ['latitude below -90', { latitude: -90.0001 }],
    ['longitude above 180', { longitude: 180.0001 }],
    ['longitude below -180', { longitude: -180.0001 }],
    ['latitude as text', { latitude: '52.5' }],
  ])('rejects %s', (_label, patch) => {
    expect(locationSchema.safeParse({ ...place, ...patch }).success).toBe(false)
  })

  it('accepts the exact bounds', () => {
    expect(locationSchema.safeParse({ ...place, latitude: -90, longitude: 180, name: 'x'.repeat(200) }).success).toBe(true)
  })
})
