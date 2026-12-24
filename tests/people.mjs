import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// Use the live tour and its renderer. Between captures, advance the normal
// simulation on a fixed clock without drawing several hundred unused frames.
const server = await createServer({
  cacheDir: 'node_modules/.vite-people',
  server: { host: '127.0.0.1', port: 5195, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-800))
})
// Set the output directory per pass to keep before/after evidence side by side.
const dir = 'qa-runs/' + (process.argv[2] ?? 'people')
await mkdir(dir, { recursive: true })
try {
  const url = server.resolvedUrls.local[0]
  console.log(url)
  await page.goto(url + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  async function shot(id, name, x, z, yaw, pitch, seconds) {
    const view = await page.evaluate(
      async ({ id, x, z, yaw, pitch, seconds }) => {
        const w = qa.world,
          s = w.state
        if (s.id !== id) await qa.go(id)
        if (s.id !== id) throw Error('Could not load ' + id)
        const render = w.renderer.render
        let scene = null
        const high = s.high
        s.paused = false
        s.high = false
        Object.assign(s.view, { x, z, yaw, pitch })
        const now = performance.now()
        try {
          // The final pass draws only a screen-filling mesh, not the ship.
          w.renderer.render = (a) => {
            if (a.isScene) scene = a
          }
          w.render(now)
          for (let i = 1; i <= seconds * 30; i++) w.render(now + (i * 1000) / 30)
        } finally {
          w.renderer.render = render
          s.high = high
          w.render(now + seconds * 1000)
          s.paused = true
        }
        const actors = []
        scene.traverseVisible((o) => {
          if (!o.userData.travel || Math.abs(o.position.y - s.floor.height(x, z)) > 0.4) return
          if (
            (id === 'dining' && o.parent.position.z >= 0) ||
            (id === 'reception' && o.parent.position.z !== 0)
          )
            return
          const { duty, index, avoiding } = o.userData.travel
          const dist = Math.hypot(x - o.position.x, z - o.position.z)
          actors.push([
            o.userData.role,
            duty,
            index,
            +o.position.x.toFixed(2),
            +o.position.z.toFixed(2),
            +dist.toFixed(3),
            avoiding,
          ])
        })
        actors.sort((a, b) => a[5] - b[5])
        return actors.slice(0, 3)
      },
      { id, x, z, yaw, pitch, seconds },
    )
    console.log(name, view)
    assert.ok(view.length)
    assert.ok(view[0][5] > 0.62)
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
    return view
  }

  await shot('boat', 'gespraech', 6.95, 11.63, 2.02, -0.18, 1.3)
  await shot('boat', 'gast', 5.45, 12.12, 1.34, -0.084, 0.51)
  await shot('boat', 'dame', 4.31, 12.64, -1.96, -0.184, 0.53)
  if (!process.argv.includes('--deck')) {
    for (const id of ['engine', 'boilers']) {
      const workers = await page.evaluate(async (id) => {
        await qa.go(id)
        const w = qa.world,
          s = w.state,
          render = w.renderer.render
        const high = s.high
        let scene
        try {
          s.paused = false
          s.high = false
          w.renderer.render = (a) => {
            if (a.isScene) scene = a
          }
          w.render(performance.now())
        } finally {
          w.renderer.render = render
          s.high = high
          s.paused = true
        }
        const people = []
        scene.traverseVisible((o) => {
          if (o.userData.role === 'worker' && o.userData.travel && o.parent.position.y === 0)
            people.push({ x: o.position.x, z: o.position.z, yaw: o.rotation.y, index: o.userData.identity })
        })
        return people
      }, id)
      console.log(id, workers)
      assert.ok(workers.length >= 2)
      for (const [i, { x, z, yaw }] of workers.slice(0, 2).entries()) {
        const angle = yaw + (i === 0 ? 0 : -0.43)
        const d = i === 0 ? 0.901 : 1.18
        const near = await shot(
          id,
          id + (i === 0 ? '' : '-profil'),
          x + Math.sin(angle) * d,
          z + Math.cos(angle) * d,
          angle,
          i === 0 ? -0.185 : -0.25,
          1.2,
        )
        assert.equal(near[0][0], 'worker')
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
