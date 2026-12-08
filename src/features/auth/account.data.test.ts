export {}

vi.mock('server-only', () => ({}))

const deleteUser = vi.fn()
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ auth: { admin: { deleteUser } } }),
}))

const { deleteAuthUser } = await import('./account.data')

beforeEach(() => {
  deleteUser.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('deleteAuthUser (AC-22)', () => {
  it('hard-deletes exactly the given account', async () => {
    deleteUser.mockResolvedValue({ data: {}, error: null })
    await expect(deleteAuthUser('11111111-1111-1111-1111-111111111111')).resolves.toEqual({ ok: true })
    expect(deleteUser).toHaveBeenCalledWith('11111111-1111-1111-1111-111111111111', false)
  })

  it('reports failure on an API error', async () => {
    deleteUser.mockResolvedValue({ data: null, error: { status: 500, code: 'unexpected_failure' } })
    await expect(deleteAuthUser('x')).resolves.toEqual({ ok: false })
  })

  it('reports failure when the service is unreachable', async () => {
    deleteUser.mockRejectedValue(new Error('timeout'))
    await expect(deleteAuthUser('x')).resolves.toEqual({ ok: false })
  })
})
