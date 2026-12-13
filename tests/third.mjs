import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'qa-runs/' + (process.argv[2] || 'third')
await mkdir(folder, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-third',
  server: { host: '127.0.0.1', port: 5195, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  console.log(
    await page.evaluate(async () => {
      await qa.go('third')
      const w = qa.world,
        s = w.state
      return [s.id, s.floor.seats.length, s.view]
    }),
  )
  const shots = [
    ['breakfast', 1.42, 13.18, 0.708, -0.202],
    ['entry', 0, 13.936, -0.841, -0.066],
    ['chairs', -3.84, 8.43, 1.29, -0.19],
    ['step', 0, -0.83, 0, 0.25],
    ['plate', 8.02, 8.43, 0, -0.74],
    ['stair', 0, -6.56, Math.PI, -0.426],
    ['gateway', -3.84, 2.52, 0, -0.1],
    ['outer', 12.98, -8.43, 1.54, -0.18],
    ['back', 8.85, -13.92, Math.PI - 0.24, -0.13],
    ['bow', -4.0, -14.05, Math.PI - 0.45, -0.153],
    ['aft', 3.84, 13.94, -0.52, -0.13],
  ]
  for (const [name, x, z, yaw, pitch] of shots) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(name)) continue
    const ok = await page.evaluate(
      ({ x, z, yaw, pitch }) => {
        const w = qa.world,
          s = w.state
        Object.assign(s.view, { x, z, yaw, pitch })
        s.paused = false
        w.render(performance.now())
        return [s.floor.clear(x, z), s.floor.height(x, z), s.id, s.floor.seats.length]
      },
      { x, z, yaw, pitch },
    )
    console.log(name, ok)
    assert.ok(ok[0])
    assert.equal(ok[1], name === 'stair' ? 2.5908 : 0)
    assert.equal(ok[2], 'third')
    assert.equal(ok[3], 473)
    await page.waitForTimeout(215)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
