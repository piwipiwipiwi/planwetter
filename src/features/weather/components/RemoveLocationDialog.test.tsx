import * as React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { RemoveLocationDialog } from './RemoveLocationDialog'
import { SavedLocation } from './SavedLocation'

function Harness({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <span>{open ? 'offen' : 'geschlossen'}</span>
      <RemoveLocationDialog open={open} onOpenChange={setOpen} onConfirm={onConfirm} />
    </>
  )
}
const confirmButton = () => screen.getByRole('button', { name: 'Ort entfernen' })

describe('RemoveLocationDialog', () => {
  it('AC-6: shows the text and both buttons', () => {
    render(<Harness onConfirm={vi.fn()} />)
    expect(
      screen.getByText('Dein gespeicherter Ort wird gelöscht. Du kannst danach jederzeit einen neuen Ort suchen.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeInTheDocument()
    expect(confirmButton()).toBeInTheDocument()
  })

  it('EC-5: cancelling or Escape closes and removes nothing', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.getByText('geschlossen')).toBeInTheDocument())

    render(<Harness onConfirm={onConfirm} />)
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
    await waitFor(() => expect(screen.getAllByText('geschlossen')).toHaveLength(2))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('AC-6, EC-1: confirming removes once, buttons locked while running, then closes', async () => {
    let finish!: () => void
    const onConfirm = vi.fn(() => new Promise<void>((r) => (finish = r)))
    render(<Harness onConfirm={onConfirm} />)
    fireEvent.click(confirmButton())
    await waitFor(() => expect(confirmButton()).toBeDisabled())
    fireEvent.click(confirmButton())
    expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeDisabled()
    expect(screen.getByText('offen')).toBeInTheDocument()
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await act(async () => finish())
    await waitFor(() => expect(screen.getByText('geschlossen')).toBeInTheDocument())
  })
})

describe('SavedLocation', () => {
  const berlin = { name: 'Berlin', region: 'Land Berlin', country: 'Deutschland', latitude: 52.52, longitude: 13.41 }

  it('AC-5: shows name and „Region, Land“ with both actions', () => {
    const onChange = vi.fn()
    render(<SavedLocation location={berlin} changing={false} onChange={onChange} onRemove={vi.fn()} />)
    expect(screen.getByText('Berlin')).toBeInTheDocument()
    expect(screen.getByText('Land Berlin, Deutschland')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ort ändern' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('shows only the country when there is no region, and hides „Ort ändern“ while changing', () => {
    render(<SavedLocation location={{ ...berlin, region: null }} changing onChange={vi.fn()} onRemove={vi.fn()} />)
    expect(screen.getByText('Deutschland')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ort ändern' })).not.toBeInTheDocument()
  })

  it('AC-6: „Ort entfernen“ opens the confirmation first', async () => {
    const onRemove = vi.fn().mockResolvedValue(undefined)
    render(<SavedLocation location={berlin} changing={false} onChange={vi.fn()} onRemove={onRemove} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ort entfernen' }))
    expect(onRemove).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ort entfernen' }))
    await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1))
  })
})

