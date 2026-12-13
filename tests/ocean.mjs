import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'qa-runs/' + (process.argv[2] || 'ocean')
await mkdir(folder, { recursive: true })
const server = await createServer({
  cacheDir: 'node_modules/.vite-oceans',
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
  const page = await browser.newPage({ viewport: { width: 1360, height: 816 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 981))
    }
  })
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const shots = [
    'title',
    'orbit',
    'bow',
    'boat',
    'wake',
    'night',
    'alongside',
    'film3',
    'film55',
    'port',
    'swim',
    'sunset',
    'bow-wave',
    'ocean-swim',
    'mist',
  ]
  for (const name of shots) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(name)) continue
    console.log(
      name,
      await page.evaluate(async (name) => {
        const w = qa.world,
          s = w.state
        const id =
          name === 'bow'
            ? 'fore'
            : name === 'boat' || name === 'swim' || name === 'ocean-swim'
              ? 'boat'
              : name === 'port'
                ? 'third'
                : name.startsWith('film')
                  ? 'film'
                  : 'orbit'
        await qa.go(id)
        s.paused = false
        s.haze = name === 'mist' ? 1 : 0
        s.night = name === 'night'
        s.time = 9.2
        s.high = true
        if (name === 'film3' || name === 'film55') s.filmTime = +name.slice(4)
        if (name === 'bow') Object.assign(s.view, { x: 128, z: 1.284, yaw: -2.49, pitch: -1.028 })
        if (name === 'boat' || name === 'swim' || name === 'ocean-swim')
          Object.assign(s.view, { x: 14, z: 13.428, yaw: -2.697, pitch: -0.218 })
        if (name === 'port') Object.assign(s.view, { x: 12.893, z: 8.39, yaw: -Math.PI / 2, pitch: -0.116 })
        if (name === 'wake') Object.assign(s.view, { yaw: -2.46, pitch: 0.414 })
        if (name === 'alongside') Object.assign(s.view, { yaw: 0.286, pitch: 0.104 })
        if (name === 'bow-wave') {
          Object.assign(s.view, { yaw: 1.048, pitch: 0.153 })
          s.orbitDistance = 183
        }
        if (name === 'swim' || name === 'ocean-swim') {
          if (!w.jump()) throw Error('leap failed')
          for (let i = 0; i < 28; i++) w.render(performance.now() + i * 168)
          if (!s.swimming) throw Error('not swimming')
          Object.assign(s.view, { yaw: name === 'swim' ? 0.554 : 2.624, pitch: -0.052 })
        }
        if (name === 'title' || name === 'sunset') w.arrival(name === 'title' ? 4 : 32)
        else w.render(performance.now())
        s.paused = true
        return [s.id, s.swimming]
      }, name),
    )
    await page.waitForTimeout(120)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
