import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({
  cacheDir: 'node_modules/.vite-smoking',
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
const dir = 'qa-runs/' + (process.argv[2] ?? 'smoking')
await mkdir(dir, { recursive: true })
try {
  await page.goto(server.resolvedUrls.local[0] + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const data = await page.evaluate(async () => {
    await qa.go('smoking')
    const w = qa.world,
      s = w.state,
      f = s.floor,
      render = w.renderer.render,
      high = s.high
    s.high = false
    let scene = null
    try {
      w.renderer.render = (a) => {
        if (a.isScene && a.children.length > 3) scene = a
      }
      s.paused = false
      const now = performance.now()
      w.render(now)
      // The company is dressed a few people at a time.
      for (let i = 1; i <= 60; i++) w.render(now + 16 * i)
      const everyone = []
      scene.traverseVisible((o) => {
        if (o.userData.travel) everyone.push(o)
      })
      // The other rooms stand in the same scene. Ours is where that steward walks.
      const home = everyone.find(
        ({ userData, position: q }) =>
          userData.role === 'steward' && Math.hypot(q.x - 0.41, q.z + 5.84) < 0.3 && Math.abs(q.y) < 1,
      )?.parent
      const people = everyone.filter((o) => o.parent === home)
      const actors = people.map((p) => [
        p.userData.role,
        +p.position.x.toFixed(2),
        +p.position.z.toFixed(2),
        f.clear(p.position.x, p.position.z),
        0,
      ])
      let collision
      for (let i = 1; i <= 390; i++) {
        w.render(now + 150 * i)
        for (const [j, p] of people.entries()) {
          const { x, z } = p.position
          if (!f.clear(x, z)) collision = [j, x, z]
          actors[j][4] = Math.max(p.userData.travel.index, actors[j][4])
        }
      }
      const grid = 0.08,
        N = 251,
        pts = new Map()
      const p = [f.spawn.x, f.spawn.z],
        ix = Math.round(p[0] / grid),
        iz = Math.round(p[1] / grid)
      let q = [[ix, iz]]
      pts.set(ix + iz * N, true)
      while (q.length) {
        const [x, z] = q.pop()
        for (const [u, v] of [
          [x + 1, z],
          [x - 1, z],
          [x, z + 1],
          [x, z - 1],
        ])
          if (!pts.has(u + v * N) && f.clear(u * grid, v * grid)) {
            pts.set(u + v * N, true)
            q.push([u, v])
          }
      }
      const accessible = (x, z) => pts.has(Math.round(x / grid) + N * Math.round(z / grid))
      const bad = []
      for (const seat of f.seats) {
        // Somebody already sits here.
        if (seat.taken) continue
        let found = false
        for (let i = 0; i < 64 && !found; i++) {
          for (let j = 5; j <= 18; j++) {
            const x = seat.x + grid * j * Math.cos((i * Math.PI) / 32),
              z = seat.z + grid * j * Math.sin((i * Math.PI) / 32)
            if (accessible(x, z) && f.seatAt({ x, z, yaw: Math.atan2(x - seat.x, z - seat.z) }) === seat) {
              found = true
              break
            }
          }
        }
        if (!found) bad.push([seat.x, seat.z].map((v) => +v.toFixed(3)))
      }
      const joins = [
        [-4.95, -9.31],
        [-4.45, 8.76],
        [4.45, 8.76],
        [0, -6.96],
        [-5.949, 4.457],
        [5.949, 4.457],
        [-5.32, -7.431],
        [4.537, -7.431],
      ]
      const obstructed = joins.filter(([x, z]) => !accessible(x, z))
      const straight = []
      for (let z = 8.74; z >= -9.36; z -= 0.02) if (!f.clear(-4.45, z)) straight.push(+z.toFixed(2))
      // Check the real movement loop and the shared transform at both crossings.
      Object.assign(s.view, { x: -4.45, z: 8.786, yaw: 0, pitch: 0 })
      let t = now + 59000
      const crossings = [s.id]
      try {
        for (const dir of [0, Math.PI]) {
          s.view.yaw = dir
          s.keys.add('KeyW')
          const from = s.id
          for (let j = 0; j < 250 && s.id === from; j++) w.render((t += 125))
          crossings.push(s.id)
          for (let j = 0; j < 4; j++) w.render((t += 125))
        }
      } finally {
        s.keys.clear()
      }
      return {
        spawn: f.spawn,
        actors,
        crossings,
        collision,
        accessibleArea: +(pts.size * grid * grid).toFixed(1),
        seats: f.seats.length,
        bad,
        obstructed,
        straight: straight.slice(0, 12),
      }
    } finally {
      w.renderer.render = render
      s.high = high
      s.paused = true
    }
  })
  console.log(data)
  const audio = await page.evaluate(async () => {
    const { hearthSound } = await import('/src/smokingSound.ts')
    async function measure(x, z, mute = false) {
      const ctx = new OfflineAudioContext(2, 24000, 48000),
        mix = ctx.createGain()
      mix.connect(ctx.destination)
      hearthSound({ enabled: !mute, ctx, mix, ambientBus: mix }, { x, z, yaw: 0 })
      const data = await ctx.startRendering()
      return [0, 1].map((i) => Math.sqrt(data.getChannelData(i).reduce((a, b) => a + b * b, 0)))
    }
    return {
      left: await measure(1.18, -7.09),
      right: await measure(-1.18, -7.09),
      far: await measure(1.18, -0.4),
      muted: await measure(1.18, -7.09, true),
    }
  })
  console.log('hearth', audio)
  assert.ok(audio.left[0] > audio.left[1] && audio.right[0] < audio.right[1])
  assert.ok(audio.left[0] > audio.far[0] * 3)
  assert.deepEqual(audio.muted, [0, 0])
  const shots = [
    ['eingang', -4.45, 8.78, -0.015, -0.064],
    ['kamin', 0.02, -4.861, 0.01, -0.071],
    ['club', -4.45, -0.646, -0.696, -0.116],
    ['erker', -4.46, 4.7, 1.642, -0.074],
    ['spiegel', -4.369, 0.17, 1.51, -0.018],
    ['veranda', -4.417, -6.906, 0.173, -0.063],
    ['karten', -4.491, -2.886, -1.981, -0.435],
    ['feuer', 0.45, -6.716, 0.367, -0.519],
    ['abend', -4.44, -1.74, -0.615, -0.082, true],
  ]
  for (const [name, x, z, yaw, pitch, night = false] of shots) {
    if (process.argv[3] && !process.argv.slice(3).includes(name)) continue
    const summary = await page.evaluate(
      ([x, z, yaw, pitch, night]) => {
        const w = qa.world,
          s = w.state
        Object.assign(s.view, { x, z, yaw, pitch })
        s.night = night
        s.paused = false
        w.render(performance.now())
        s.paused = true
        return [s.id, s.floor.clear(x, z)]
      },
      [x, z, yaw, pitch, night],
    )
    console.log(name, summary)
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  }
  assert.deepEqual(data.crossings, ['smoking', 'veranda', 'smoking'])
  assert.equal(data.collision, undefined)
  assert.equal(data.actors.length, 5)
  assert.equal(data.actors.find((a) => a[0] === 'steward')[4], 3)
  assert.equal(data.seats, 102)
  assert.deepEqual(data.bad, [])
  assert.deepEqual(data.obstructed, [])
  assert.deepEqual(data.straight, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
