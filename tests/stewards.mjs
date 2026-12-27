import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// Use the live tour and its renderer. Between captures, advance the normal
// simulation on a fixed clock without drawing several hundred unused frames.
const server = await createServer({
  cacheDir: 'node_modules/.vite-stewards',
  server: { host: '127.0.0.1', port: 5197, watch: null },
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
const dir = 'qa-runs/stewards'
await mkdir(dir, { recursive: true })
try {
  const url = server.resolvedUrls.local[0]
  console.log(url)
  await page.goto(url + '?test&raum=bootsdeck')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  async function shot(id, name, x, z, yaw, pitch, seconds) {
    const view = await page.evaluate(
      async ({ id, x, z, yaw, pitch, seconds }) => {
        const w = qa.world,
          s = w.state
        if (s.id !== id) await qa.go(id)
        const render = w.renderer.render
        let scene = null
        const high = s.high
        s.paused = false
        s.high = false
        Object.assign(s.view, { x, z, yaw, pitch })
        const now = performance.now()
        try {
          // The post-processing passes draw plain meshes after the scene.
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
          // Neighbouring rooms stand at their true place in the ship.
          const own = { dining: 26.67, reception: 1.3716 }[id]
          if (own && Math.abs(o.parent.position.z - own) > 0.01) return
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
  if (!process.argv.includes('--rooms')) {
    const pair = await shot('boat', 'gespraech', 6.95, 11.63, 2.02, -0.18, 1.3)
    assert.deepEqual(new Set(pair.slice(0, 2).map((a) => a[1])), new Set(['talk', 'listen']))
    const crew = await shot('boat', 'gang', -4.36, 10.69, 1.47, -0.26, 2.4)
    const follow = await shot('boat', 'ausweichen', -4.36, 10.69, 0.95, -0.34, 1.55)
    assert.notDeepEqual(crew[0].slice(3), follow[0].slice(3))
    await shot('boat', 'wache', 19.32, 11.81, -1.94, -0.18, 1)
    await shot('boat', 'gast', 5.45, 12.12, 1.34, -0.084, 0.51)
    await shot('boat', 'dame', 4.31, 12.64, -1.96, -0.184, 0.53)
    await shot('boat', 'reling', 6.95, 11.63, 2.02, -0.18, 6)
    await shot('promenade', 'promenade', -20.1, -11.96, 1.27, -0.19, 5.5)
    await shot('hall3', 'flur', -9.3, 6, 1.85, -0.23, 3.4)
    await shot('dining', 'service', -3.842, 14.75, 0.44, -0.24, 12.7)
    await page.evaluate(async () => qa.go('reception'))
    await page.waitForTimeout(450)
    await shot('reception', 'empfang', 4.32, 3.57, 0.16, -0.14, 3.9)
  }
  for (const id of [
    'dining',
    'reception',
    'smoking',
    'library',
    'writing',
    'lounge',
    'bridge',
    'restaurant',
    'second',
    'third',
    'road',
  ]) {
    const sample = await page.evaluate(async (id) => {
      const w = qa.world,
        s = w.state
      await qa.go(id)
      // Nobody stands on the spot where the steward stops.
      if (id === 'second') s.view.z += 1.9
      if (id === 'third') Object.assign(s.view, { x: 0, z: s.view.z + 2.696 })
      const render = w.renderer.render
      let scene = null
      const high = s.high
      s.paused = false
      s.high = false
      const now = performance.now()
      try {
        w.renderer.render = (a) => {
          if (a.isScene) scene = a
        }
        w.render(now)
        const actors = []
        scene.traverseVisible((o) => {
          if (!o.userData.travel) return
          if (o.parent.userData.station && o.parent.userData.station !== id) return
          actors.push(o)
        })
        const f = s.floor
        const visits = actors.map((o) => ({
          start: o.position.toArray(),
          role: o.userData.role,
          stops: [],
          clear: true,
          walked: 0,
          min: 100,
          closest: 100,
        }))
        for (let i = 1; i <= 710; i++) {
          const before = actors.map((o) => o.position.clone())
          w.render(now + i * 150)
          for (const [j, o] of actors.entries()) {
            const v = visits[j],
              a = o.userData.travel,
              p = o.position
            const r = f.clear(p.x, p.z)
            if (!r && !v.blocked) v.blocked = p.toArray()
            v.clear &&= r
            v.walked += p.distanceTo(before[j])
            if (a.started > 0 && !v.stops.includes(a.index)) v.stops.push(a.index)
            v.min = Math.min(
              v.min,
              ...f.blocks.map(([l, r, b, t]) =>
                Math.hypot(Math.max(0, l - p.x, p.x - r), Math.max(0, b - p.z, p.z - t)),
              ),
            )
            for (let k = 0; k < j; k++) v.closest = Math.min(v.closest, p.distanceTo(actors[k].position))
          }
        }
        if (!['bridge', 'road'].includes(id)) {
          s.view.yaw = 0
          if (id === 'reception') s.view.x = 3.78
          // The tour begins in front of a table here. The aisle runs beside it.
          if (id === 'lounge') Object.assign(s.view, { x: 4.28, z: 7.6 })
          s.keys.add('KeyW')
          // Follow the central cross-aisle around the second-class buffet
          // and one of the two bulkhead openings in third class.
          const via =
            id === 'second'
              ? [
                  [0.27, -3.12],
                  [1.81, -3.12],
                ]
              : id === 'third'
                ? [
                    [0, 13.05],
                    [2.98, 13.05],
                    [4.08, 13.94],
                  ]
                : []
          const dt = via.length ? 60 : 121
          for (let j = 1; j * dt <= 172 * 121; j++) {
            if (via.length) {
              const dx = s.view.x - via[0][0],
                dz = s.view.z - via[0][1]
              if (Math.hypot(dx, dz) < 0.116) via.shift()
              s.view.yaw = via.length ? Math.atan2(s.view.x - via[0][0], s.view.z - via[0][1]) : 0
            }
            w.render(now + 710 * 150 + j * dt)
            if (s.id !== id) break
            for (const o of actors)
              if (Math.hypot(o.position.x - s.view.x, o.position.z - s.view.z) < 0.639)
                throw Error(id + ' collision with ' + o.userData.role)
          }
          if (via.length || (s.id === id && s.view.z > f.region[2] + (id === 'writing' ? 2 : 1.14)))
            throw Error(id + ' obstruction ' + JSON.stringify(s.view) + ' / ' + f.region)
        }
        return visits
      } finally {
        s.keys.clear()
        w.renderer.render = render
        s.high = high
        w.render(now + 710 * 150)
        s.paused = true
      }
    }, id)
    assert.ok(sample.length > 0, id)
    for (const v of sample) {
      const note = id + ' ' + JSON.stringify(v)
      // The trio plays behind a barrier of its own. It stays there, and nobody walks in.
      if (v.role === 'musician') {
        assert.ok(v.walked < 0.05 && v.closest > 0.75, note)
        continue
      }
      assert.ok(v.clear && v.min > 0.325 && v.closest > 0.75, note)
      if (v.role === 'steward') {
        const count = id === 'dining' ? 8 : id === 'reception' && v.start[0] > 0 ? 6 : 4
        assert.ok(v.walked > 9, note)
        assert.equal(v.stops.length, count, note)
      }
    }
    console.log(
      id,
      sample.length,
      'actors, minimum clearance',
      Math.min(...sample.map((v) => v.min)).toFixed(3),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
