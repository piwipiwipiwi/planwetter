// @vitest-environment node
// PROJ-1 BUG-6 (SEC-06): every page carries the browser security headers. The app runs locally
// without a host in front (PRD → Hosting), so next.config is the only place that sets them.
import nextConfig from '../../next.config'

async function headersFor(path: string) {
  const rules = (await nextConfig.headers?.()) ?? []
  const matching = rules.filter((r) => r.source === '/:path*' || r.source === path)
  return Object.fromEntries(matching.flatMap((r) => r.headers).map((h) => [h.key.toLowerCase(), h.value]))
}

it('BUG-6 (SEC-06): login and every other page cannot be framed and send the security headers', async () => {
  const h = await headersFor('/login')
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['referrer-policy']).toBe('origin-when-cross-origin')
  expect(h['strict-transport-security']).toMatch(/max-age=\d+/)
})
