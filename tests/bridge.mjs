import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({
  cacheDir: 'node_modules/.vite-bridge',
  server: { host: '127.0.0.1', port: 5224, watch: null, hmr: false },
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
page.on('pageerror', (e) => {
  console.error(String(e))
  errors.push(String(e))
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(-800))
    errors.push(m.text())
  }
})
const dir = 'qa-runs/' + (process.argv[2] ?? 'bridge')
await mkdir(dir, { recursive: true })
try {
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const shots = [
    ['rad', 0, 1.017, 0, -0.27],
    ['stand', 1.198, 0.994, 0.822, -0.284],
    ['kompass', 1.003, -0.691, 0.98, -0.279],
    ['befehle', -1.312, 0.752, 0.773, -0.279],
    ['telegraf', -3.473, -0.474, 0.932, -0.569],
    ['karte', -2.496, 0.41, 3.14159, -0.569],
    ['brueckennock', -9.58, 0.752, 1.008, -0.145],
    ['peilung', 5.29, -0.412, -0.49, -0.428],
    ['licht', 10.11, -0.69, -0.442, -0.258],
    ['fluegel', 5.002, 0.745, -1.123, -0.09],
    ['pfeife', -0.826, -0.859, -0.291, -0.372],
    ['bug', 1.976, -1.206, 0.079, -0.143],
    ['nacht', -0.994, 1.339, -0.63, -0.218, true],
  ]
  await page.evaluate(async () => await qa.go('bridge'))
  for (const [name, x, z, yaw, pitch, night = false] of shots) {
    if (process.argv[3] && !process.argv.slice(3).includes(name)) continue
    const report = await page.evaluate(
      ([x, z, yaw, pitch, night]) => {
        const w = qa.world,
          s = w.state
        Object.assign(s.view, { x, z, yaw, pitch })
        s.night = night
        s.paused = false
        w.render(performance.now())
        s.paused = true
        return [s.id, s.floor.clear(x, z), s.action?.kind]
      },
      [x, z, yaw, pitch, night],
    )
    assert.ok(report[1], name)
    console.log(name, report)
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  }
  const result = await page.evaluate(() => {
    const w = qa.world,
      s = w.state,
      f = s.floor,
      render = w.renderer.render,
      high = s.high
    s.high = false
    s.night = false
    let root
    try {
      w.renderer.render = (a) => {
        // Ignore the full-screen postprocessing scenes after the main pass.
        if (!root)
          a.traverseVisible((o) => {
            if (o.userData.bridgeAction) root = o
          })
      }
      s.paused = false
      let t = performance.now()
      const tick = () => w.render((t += 77))
      Object.assign(s.view, f.spawn)
      tick()
      if (!root) throw Error('Bridge is missing from the rendered scene')
      const actors = root.children.filter((o) => o.userData.travel)
      const signals = []
      for (const [x, z, yaw, pitch] of [
        [5.29, -0.412, -0.49, -0.428],
        [10.11, -0.69, -0.442, -0.258],
        [-0.826, -0.859, -0.291, -0.372],
      ]) {
        Object.assign(s.view, { x, z, yaw, pitch })
        tick()
        const kind = s.action?.kind
        w.use()
        tick()
        signals.push([kind, s.action?.label])
      }
      Object.assign(s.view, f.spawn)
      tick()
      const clock = () => {
        const notes = []
        root.traverseVisible((o) => {
          if (o instanceof Object && o.isGroup)
            notes.push([o.position.x, o.position.y, o.position.z, o.rotation.z])
        })
        return notes
      }
      const helm = s.action?.kind
      w.use()
      for (let i = 0; i < 22; i++) tick()
      const before = clock()
      Object.assign(s.view, { x: -3.473, z: -0.474, yaw: 0.932, pitch: -0.569 })
      tick()
      const bell = s.action?.kind
      w.use()
      for (let i = 0; i < 39; i++) tick()
      const after = clock()
      const moved = after.filter((o, i) => Math.abs(before[i][3] - o[3]) > 0.24)
      Object.assign(s.view, f.spawn)
      let collision
      const stops = new Set()
      for (let i = 0; i < 665; i++) {
        tick()
        for (const p of actors) {
          const { x, z } = p.position
          if (!f.clear(x, z)) collision = [x, z]
          if (p.userData.travel.started > 0) stops.add(p.userData.travel.index)
        }
      }
      const q = { x: 0, z: 0.815 }
      f.move(q, 12.3, 0)
      const starboard = q.x
      f.move(q, -24.6, 0)
      return {
        signals,
        helm,
        angle: root.userData.angle,
        bell,
        moved: moved.length,
        actors: actors.length,
        collision,
        stops: [...stops],
        starboard,
        port: q.x,
      }
    } finally {
      w.renderer.render = render
      s.paused = true
      s.high = high
    }
  })
  console.log(result)
  assert.equal(result.helm, 'helm')
  assert.deepEqual(
    result.signals.map((s) => s[0]),
    ['bearing', 'lamp', 'whistle'],
  )
  assert.match(result.signals[0][1], /334°/)
  assert.ok(result.angle > 1)
  assert.equal(result.bell, 'bell')
  assert.ok(result.moved >= 8)
  assert.equal(result.actors, 4)
  assert.deepEqual(result.stops, [0, 1, 2])
  assert.equal(result.collision, undefined)
  assert.ok(result.starboard > 12 && result.port < -12)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
