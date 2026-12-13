import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { rooms } from '../src/manifest.ts'

const server = await createServer({
  cacheDir: 'node_modules/.vite-cabin-details',
  server: { host: '127.0.0.1', port: 5224, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const folder = 'qa-runs/cabin-details'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
try {
  await mkdir(folder, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(115000)
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  page.on('requestfailed', (r) => console.error(r.url(), r.failure()))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 300))
      errors.push(m.text().slice(0, 300))
    }
  })
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.waitForSelector('#home.sailing', { state: 'attached' })
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const cases = [
    ['class3', 'class3', 0.901, 0, -0.27, true],
    ['tank', 'class3', 2.833, 0, -0.28, false],
    ['bunk', 'class3', 1.516, 1.09, -0.446, false],
    ['class2', 'class2', 0.875, 0, -0.302, true],
    ['class1', 'class1', 0.835, 0, -0.266, true],
    ['pillow', 'class1', 2.038, 0.736, -0.641, true],
    ['cupboard', 'class1', 1.034, -1.32, -0.229, true],
    ['crew', 'crew', 0.919, 0, -0.28, true],
    ['officer', 'officers', 0.869, 0, -0.28, true],
  ]
  for (const [name, kind, depth, yaw, pitch, outside] of cases) {
    if (process.argv[2] && !process.argv.slice(2).includes(name)) continue
    const c = rooms.find(
      (r) => r.kind === kind && r.side === -1 && r.dir === (outside ? -1 : 1) && !r.target && !r.area,
    )
    assert.ok(c, name)
    const result = await page.evaluate(
      async ({ c, depth, yaw, pitch }) => {
        const hall = 'hall' + c.deck
        if (qa.world.state.id !== hall) await qa.go(hall, c.key)
        const w = qa.world,
          s = w.state
        Object.assign(s.view, {
          x: c.x,
          z: c.z + c.dir * depth,
          yaw: yaw + (c.dir === 1 ? Math.PI : 0),
          pitch,
        })
        s.paused = false
        w.render(performance.now())
        return [s.floor.clear(s.view.x, s.view.z), s.current?.key]
      },
      { c, depth, yaw, pitch },
    )
    console.log(name, result)
    assert.equal(result[1], c.key)
    assert.ok(result[0])
    await page.waitForTimeout(180)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
