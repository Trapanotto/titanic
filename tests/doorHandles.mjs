// Doors stay shut until the visitor opens them: public doors, cabins, and the
// doors within the suites, the saloons and the captain's quarters.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
page.setDefaultTimeout(120000)
// `node tests/doorHandles.mjs 1/3` walks through a third of them.
const [part, parts] = (process.argv[2] ?? '1/1').split('/').map(Number)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.text().startsWith('Türen')) console.log(m.text())
  if (m.type() === 'error') errors.push(m.text().slice(-650))
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&doors')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  const result = await page.evaluate(
    async ({ part, parts }) => {
      const { rooms, hallId, layouts } = await import('/src/manifest.ts')
      const { gateFrames, linkedGate } = await import('/src/gateways.ts')
      const { insideDoor, doorOffset, openings } = await import('/src/aDoors.ts')
      const { doorkeeper } = await import('/src/doorkeeper.ts')
      const { onHall } = await import('/src/parlours.ts')
      const w = qa.world,
        s = w.state,
        draw = w.renderer.render,
        failures = []
      let now = performance.now(),
        tested = 0,
        turn = 0
      const steps = async (n, key) => {
        if (key) s.keys.add(key)
        for (let i = 0; i < n; i++) {
          w.render((now += 31.25))
          if (i % 12 === 11) await new Promise((r) => setTimeout(r))
        }
        s.keys.clear()
      }
      // Against the closed door, then with the handle, then through.
      const attempt = async (name, start, frame, view) => {
        if (turn++ % parts !== part - 1) return false
        tested++
      if (tested % 5 === 0) console.log('Türen', tested, name, Math.round(performance.now() / 1000), 's', failures.join(' | '))
        if (start) start()
        Object.assign(s.view, view)
        await steps(2)
        const id = s.id
        const inFront = () =>
          s.id === id && doorOffset(frame, s.view).depth * doorOffset(frame, view).depth > 0
        await steps(45, 'KeyW')
        if (!inFront()) return failures.push(name + ': went through a closed door')
        const label = s.action?.label
        if (!label) return failures.push(name + ': no handle at ' + JSON.stringify(s.view))
        w.use()
        // Only once the picture beyond is ready does the door move.
        for (let i = 0; i < 120 && doorkeeper.opening; i++) {
          await steps(1)
          await new Promise((r) => setTimeout(r, 4))
        }
        await steps(30, 'KeyW')
        if (inFront())
          failures.push(name + ': still in front after "' + label + '" ' + JSON.stringify(s.view))
        return true
      }
      try {
        s.high = false
        w.renderer.render = () => {}
        for (const gate of rooms.filter(linkedGate)) {
          const home = hallId(gate.deck)
          const { hall } = gateFrames(gate)
          await attempt(gate.key, () => s.id !== home && w.start(home), hall, {
            ...insideDoor(hall, 0.95),
            yaw: hall.yaw,
            pitch: -0.1,
          })
        }
        for (const [d, cells] of layouts.entries()) {
          const cabins = cells.filter((c) => c.kind && c.kind !== 'gate' && onHall(c))
          for (let i = 0; i < cabins.length; i += Math.ceil(cabins.length / 5)) {
            const c = cabins[i]
            const done = await attempt(
              c.key,
              () => s.id !== hallId(d) && w.start(hallId(d)),
              { x: c.x, z: c.z, yaw: 0 },
              {
                x: c.x,
                z: c.z - c.dir * 0.9,
                yaw: c.dir === 1 ? Math.PI : 0,
                pitch: -0.1,
              },
            )
            if (!done) continue
            // It stays open behind the visitor, who can leave without another handle.
            await steps(20)
            s.view.yaw += Math.PI
            await steps(70, 'KeyW')
            if ((s.view.z - c.z) * c.dir > 0) failures.push(c.key + ': no way back out')
          }
        }
        for (const id of ['restaurant', 'paris', 'smoking', 'veranda']) {
          const f = openings[id]
          await attempt(id, () => w.start(id), f, { ...insideDoor(f, 1.2), yaw: f.yaw, pitch: -0.1 })
        }
        for (const [id, side] of [
          ['reception', 1],
          ['reception', -1],
          ['dining', 1],
        ]) {
          const { place } = await import('/src/catalog.ts')
          const f = { x: side * 3.78, z: -place(id).length / 2, yaw: 0 }
          await attempt(id + side, () => w.start(id), f, { ...insideDoor(f, 1.2), yaw: 0, pitch: -0.1 })
        }
        const link = rooms.find((c) => c.title === 'Navigationszimmer')
        const inner = { x: link.x - (link.dir * link.w) / 2, z: link.z + link.dir * 1.5, yaw: Math.PI / 2 }
        const way = Math.sign(link.x - inner.x)
        await attempt('Kapitän', () => w.start(hallId(0)), inner, {
          x: inner.x + way * 0.9,
          z: inner.z,
          yaw: (way * Math.PI) / 2,
          pitch: -0.1,
        })
        const inC = { x: 13.008, z: 0, yaw: 0 }
        const { bathLine } = await import('/src/cSuitePlan.ts')
        inC.z = bathLine
        await attempt('Bad C', () => w.start(hallId(3)), inC, {
          x: inC.x,
          z: inC.z - 0.8,
          yaw: Math.PI,
          pitch: -0.1,
        })
        const inB = { x: 14.42, z: 5.72, yaw: 0 }
        await attempt('Suite B', () => w.start(hallId(2)), inB, { x: 14.42, z: 6.45, yaw: 0, pitch: -0.1 })
      } finally {
        w.renderer.render = draw
      }
      return { tested, failures }
    },
    { part, parts },
  )
  console.log(result.tested, 'doors')
  assert.deepEqual(result.failures, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
