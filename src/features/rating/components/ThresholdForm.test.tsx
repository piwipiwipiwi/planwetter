import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const saveThresholdsAction = vi.fn()
vi.mock('../rating.actions', () => ({ saveThresholdsAction: (...a: unknown[]) => saveThresholdsAction(...a) }))
const toast = Object.assign(vi.fn(), { error: vi.fn() })
vi.mock('sonner', () => ({ toast }))

const { ThresholdForm, formMessages } = await import('./ThresholdForm')
const { ThresholdDialog } = await import('./ThresholdDialog')
const { THRESHOLD_DEFAULTS, thresholdMessages, toFormValues } = await import('../thresholds.schema')

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement
const MAX_YELLOW = 'Höchsttemperatur: beachtenswert ab … °C'
const MAX_RED = 'Höchsttemperatur: kritisch ab … °C'
const MIN_YELLOW = 'Tiefsttemperatur: beachtenswert bei … °C oder kälter'
const MIN_RED = 'Tiefsttemperatur: kritisch bei … °C oder kälter'
const saveButton = () => screen.getByRole('button', { name: 'Grenzwerte speichern' })
function deferred<T>() {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

beforeEach(() => vi.clearAllMocks())

describe('ThresholdForm', () => {
  it('AC-1: ten text fields with decimal keyboard, prefilled with the given values', () => {
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={vi.fn()} />)
    const inputs = screen.getAllByRole('textbox')
    expect(inputs).toHaveLength(10)
    for (const input of inputs) expect(input).toHaveAttribute('inputmode', 'decimal')
    expect(field(MAX_YELLOW).value).toBe('28')
    expect(field(MIN_RED).value).toBe('0')
    expect(field('Wind: kritisch ab … km/h').value).toBe('50')
    expect(screen.getByText('Niederschlagswahrscheinlichkeit')).toBeInTheDocument()
    expect(screen.getAllByText('°C oder kälter')).toHaveLength(2)
  })

  it('AC-2, EC-7: saves the typed text, confirms and reports the stored values', async () => {
    const stored = { ...THRESHOLD_DEFAULTS, minTempYellow: 4.5, minTempRed: -3 }
    saveThresholdsAction.mockResolvedValue({ ok: true, thresholds: stored })
    const onSaved = vi.fn()
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={onSaved} />)
    fireEvent.change(field(MIN_YELLOW), { target: { value: '4,5' } })
    fireEvent.change(field(MIN_RED), { target: { value: '−3' } })
    fireEvent.click(saveButton())
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(stored))
    expect(saveThresholdsAction).toHaveBeenCalledWith({ ...toFormValues(THRESHOLD_DEFAULTS), minTempYellow: '4,5', minTempRed: '−3' })
    expect(toast).toHaveBeenCalledWith(formMessages.saved)
  })

  it('AC-3: invalid input shows the message at the field and sends nothing', async () => {
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={vi.fn()} />)
    fireEvent.change(field(MAX_RED), { target: { value: '25' } })
    fireEvent.click(saveButton())
    expect(await screen.findByText(thresholdMessages.redHigher)).toBeInTheDocument()
    expect(field(MAX_RED)).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(field(MAX_RED), { target: { value: '33' } })
    fireEvent.change(field('Wind: beachtenswert ab … km/h'), { target: { value: 'viel' } })
    fireEvent.change(field(MAX_YELLOW), { target: { value: '' } })
    fireEvent.click(saveButton())
    expect(await screen.findByText(thresholdMessages.notANumber)).toBeInTheDocument()
    expect(screen.getByText(thresholdMessages.required)).toBeInTheDocument()
    expect(saveThresholdsAction).not.toHaveBeenCalled()
  })

  it('AC-3: field messages from the server appear at the field', async () => {
    saveThresholdsAction.mockResolvedValue({ ok: false, code: 'invalid_input', fieldErrors: { maxTempYellow: 'Bitte gib eine Zahl ein.' } })
    const onSaved = vi.fn()
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={onSaved} />)
    fireEvent.click(saveButton())
    expect(await screen.findByText('Bitte gib eine Zahl ein.')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('storage failure or a thrown action → error toast, nothing reported', async () => {
    saveThresholdsAction.mockResolvedValueOnce({ ok: false, code: 'storage_failed' }).mockRejectedValueOnce(new Error('x'))
    const onSaved = vi.fn()
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={onSaved} />)
    fireEvent.click(saveButton())
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(formMessages.failed))
    await waitFor(() => expect(saveButton()).not.toBeDisabled())
    fireEvent.click(saveButton())
    await waitFor(() => expect(toast.error).toHaveBeenCalledTimes(2))
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('EC-4: a double click saves once and the button is locked while saving', async () => {
    const answer = deferred<unknown>()
    saveThresholdsAction.mockReturnValue(answer.promise)
    render(<ThresholdForm initial={THRESHOLD_DEFAULTS} onSaved={vi.fn()} />)
    fireEvent.click(saveButton())
    fireEvent.click(saveButton())
    await waitFor(() => expect(saveButton()).toBeDisabled())
    fireEvent.click(saveButton())
    await act(async () => answer.resolve({ ok: true, thresholds: THRESHOLD_DEFAULTS }))
    expect(saveThresholdsAction).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(saveButton()).not.toBeDisabled())
  })
})

describe('ThresholdDialog (AC-4)', () => {
  const saved = { ...THRESHOLD_DEFAULTS, windYellow: 25, windRed: 45 }

  it('opens with the saved values; closing without saving changes nothing', () => {
    const onSaved = vi.fn()
    const onOpenChange = vi.fn()
    const { rerender } = render(<ThresholdDialog open thresholds={saved} onOpenChange={onOpenChange} onSaved={onSaved} />)
    expect(screen.getByRole('dialog', { name: 'Grenzwerte bearbeiten' })).toBeInTheDocument()
    expect(field('Wind: beachtenswert ab … km/h').value).toBe('25')
    fireEvent.change(field('Wind: beachtenswert ab … km/h'), { target: { value: '10' } })
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    rerender(<ThresholdDialog open={false} thresholds={saved} onOpenChange={onOpenChange} onSaved={onSaved} />)
    rerender(<ThresholdDialog open thresholds={saved} onOpenChange={onOpenChange} onSaved={onSaved} />)
    expect(field('Wind: beachtenswert ab … km/h').value).toBe('25')
    expect(onSaved).not.toHaveBeenCalled()
    expect(saveThresholdsAction).not.toHaveBeenCalled()
  })

  it('saving reports the values and closes', async () => {
    saveThresholdsAction.mockResolvedValue({ ok: true, thresholds: saved })
    const onSaved = vi.fn()
    const onOpenChange = vi.fn()
    render(<ThresholdDialog open thresholds={saved} onOpenChange={onOpenChange} onSaved={onSaved} />)
    fireEvent.click(saveButton())
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
