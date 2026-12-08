import * as React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const deleteAccount = vi.fn()
const signOut = vi.fn()
vi.mock('../auth.actions', () => ({
  deleteAccount: (...a: unknown[]) => deleteAccount(...a),
  signOut: (...a: unknown[]) => signOut(...a),
}))

const { DeleteAccountDialog } = await import('./DeleteAccountDialog')
const { AppHeader } = await import('./AppHeader')
const { BfcacheGuard } = await import('./BfcacheGuard')
const { messages } = await import('../auth.rules')

function Harness() {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <span>{open ? 'offen' : 'geschlossen'}</span>
      <DeleteAccountDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
const confirmButton = () => screen.getByRole('button', { name: 'Konto endgültig löschen' })

beforeEach(() => vi.clearAllMocks())

describe('DeleteAccountDialog', () => {
  it('AC-22: shows the warning and the two buttons', () => {
    render(<Harness />)
    expect(
      screen.getByText('Dein Konto und alle deine Daten werden sofort gelöscht. Das kann nicht rückgängig gemacht werden.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeInTheDocument()
    expect(confirmButton()).toBeInTheDocument()
  })

  it('EC-6: cancelling closes the dialog and deletes nothing', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.getByText('geschlossen')).toBeInTheDocument())
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it('EC-6: Escape closes the dialog and deletes nothing', async () => {
    render(<Harness />)
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })
    await waitFor(() => expect(screen.getByText('geschlossen')).toBeInTheDocument())
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it('AC-22: confirming calls the action once, without any id, and stays open meanwhile', async () => {
    let resolve!: (v: unknown) => void
    deleteAccount.mockReturnValue(new Promise((r) => (resolve = r)))
    render(<Harness />)
    fireEvent.click(confirmButton())
    expect(deleteAccount).toHaveBeenCalledTimes(1)
    expect(deleteAccount).toHaveBeenCalledWith()
    expect(confirmButton()).toBeDisabled()
    expect(screen.getByText('offen')).toBeInTheDocument()
    await act(async () => resolve(undefined))
  })

  it('failure → message in the dialog, dialog stays open', async () => {
    deleteAccount.mockResolvedValue({ ok: false, message: messages.deleteFailed })
    render(<Harness />)
    fireEvent.click(confirmButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(messages.deleteFailed)
    expect(screen.getByText('offen')).toBeInTheDocument()
    expect(confirmButton()).toBeEnabled()
  })

  it('the action call itself fails → same message', async () => {
    deleteAccount.mockRejectedValue(new Error('network'))
    render(<Harness />)
    fireEvent.click(confirmButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(messages.deleteFailed)
  })
})

describe('AppHeader (AC-17, AC-19)', () => {
  it('shows the app name, the email and the sign-out button', () => {
    render(<AppHeader email="max@example.de" />)
    expect(screen.getByText('PlanWetter')).toBeInTheDocument()
    expect(screen.getByText('max@example.de')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abmelden' })).toHaveAttribute('type', 'submit')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})

describe('BfcacheGuard (AC-17)', () => {
  const reload = vi.fn()
  beforeEach(() => {
    vi.stubGlobal('location', { ...window.location, reload })
  })
  afterEach(() => vi.unstubAllGlobals())

  function pageshow(persisted: boolean) {
    const event = new Event('pageshow') as PageTransitionEvent
    Object.defineProperty(event, 'persisted', { value: persisted })
    window.dispatchEvent(event)
  }

  it('reloads a page restored from the back/forward cache', () => {
    render(<BfcacheGuard />)
    pageshow(false)
    expect(reload).not.toHaveBeenCalled()
    pageshow(true)
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
