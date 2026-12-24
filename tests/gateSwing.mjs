import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = 'qa-runs/' + (process.argv[2] || 'swing')
await mkdir(dir, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-doors',
  server: { host: '127.0.0.1', port: 5205, watch: null },
  logLevel: 'error',
})
await server.listen()
process.env.URL = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 625 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(process.env.URL + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  for (const [name, fromHall, d, yaw] of [
    ['hall', true, 2.118, 0.018],
    ['part', true, 1.672, 0],
    ['open', true, 0.79, 0],
    ['cross', true, 0.17, -0.28],
    ['cross2', true, 0.17, 0],
    ['cross3', true, 0.03, 0.31],
    ['back', false, 0.894, 0.01],
    ['closed', false, 2.82, 0],
  ]) {
    console.log(
      name,
      await page.evaluate(
        async ({ name, fromHall, d, yaw }) => {
          const { rooms, hallId } = await import('/src/manifest.ts')
          const { gateFrames } = await import('/src/gateways.ts')
          const { insideDoor } = await import('/src/aDoors.ts')
          const gate = rooms.find((c) => c.target === 'boat')
          const f = gateFrames(gate)
          const F = fromHall ? f.hall : f.rooms[0]
          const w = qa.world,
            s = w.state,
            id = fromHall ? hallId(gate.deck) : gate.target
          if (s.id !== id) w.start(id)
          Object.assign(s.view, insideDoor(F, d), { yaw: F.yaw + yaw, pitch: -0.21 })
          s.paused = false
          w.render(performance.now())
          if (name === 'closed') {
            for (let i = 0; i < 5; i++) w.render(performance.now() + (i + 1) * 167)
          }
          s.paused = true
          return [s.id, s.floor.clear(s.view.x, s.view.z)]
        },
        { name, fromHall, d, yaw },
      ),
    )
    await page.waitForTimeout(124)
    const shot = await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
    if (name.startsWith('cross')) {
      const visible = await page.evaluate(async (data) => {
        const img = new Image()
        img.src = 'data:image/jpeg;base64,' + data
        await img.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.drawImage(img, 0, 0, 64, 40)
        const pixels = ctx.getImageData(0, 0, 64, 40).data
        let bright = 0
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] > 175 && pixels[i + 1] > 146 && pixels[i + 2] > 106) bright++
        return bright
      }, shot.toString('base64'))
      // A shut leaf across the view leaves about a dozen bright samples. The
      // open deck has hundreds, fewer when a dark coat passes or clouds shift.
      assert.ok(visible > 120, 'The shut door is clipping through at the threshold')
    }
  }
  assert.deepEqual(errors, [])
  await browser.close()
  if (!process.argv.includes('skip')) await import('./doorways.mjs')
} finally {
  if (browser.isConnected()) await browser.close()
  await server.close()
}
