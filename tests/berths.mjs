import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'qa-runs/' + (process.argv[2] || 'berths')
await mkdir(folder, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-berths',
  server: { host: '127.0.0.1', port: 5204, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const shots = {
    steerage: [
      ['corridor', 0, 6.118, 0, -0.1],
      ['four', -1.677, 5.4864, 1.327, -0.214],
      ['mirror', -3.616, 1.8288, 1.57, -0.174],
      ['six', 1.71, 0, -1.647, -0.192],
      ['cases', 2.23, -4.8768, -2.14, -0.275],
      ['bow', -3.64, -5.4864, 1.09, -0.24],
      ['linen', -2.221, 1.8288, 2.374, -0.283],
    ],
    berths: [
      ['alley', 0, 8.476, 0, -0.09],
      ['crew', -2.34, 6.401, 1.11, -0.185],
      ['wash', 2.131, 6.401, -2.647, -0.155],
      ['seamen', -5.575, 0, 2.214, -0.16],
      ['first', 2.049, -6.401, -1.041, -0.21],
      ['second', -4.671, -6.401, 0.649, -0.18],
      ['lower', 4.714, -7.197, 0.105, -0.277],
      ['water', 2.731, 7.336, Math.PI, -0.254],
    ],
  }
  for (const [id, views] of Object.entries(shots)) {
    console.log(
      await page.evaluate(async (id) => {
        await qa.go(id)
        const w = qa.world,
          s = w.state
        return [s.id, s.floor.seats.length, s.view]
      }, id),
    )
    for (const [name, x, z, yaw, pitch] of views) {
      if (process.argv.length > 3 && !process.argv.slice(3).includes(name)) continue
      const ok = await page.evaluate(
        ({ x, z, yaw, pitch }) => {
          const w = qa.world,
            s = w.state
          Object.assign(s.view, { x, z, yaw, pitch })
          s.paused = false
          w.render(performance.now())
          return [s.floor.clear(x, z), s.floor.height(x, z), s.id]
        },
        { x, z, yaw, pitch },
      )
      console.log(name, ok)
      assert.ok(ok[0])
      assert.equal(ok[2], id)
      await page.waitForTimeout(180)
      await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
