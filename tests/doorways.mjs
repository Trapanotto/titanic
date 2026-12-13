import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
page.setDefaultTimeout(75000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-650))
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  // Load one starting position per door, then walk across and back with
  // uninterrupted keyboard input. Skip the GPU draw for the fixed-clock loop.
  const result = await page.evaluate(async () => {
    const { rooms, hallId, deckPortal } = await import('/src/manifest.ts')
    const { gateFrames, linkedGate } = await import('/src/gateways.ts')
    const { insideDoor, doorOffset } = await import('/src/aDoors.ts')
    const { pace } = await import('/src/stride.ts')
    const w = qa.world,
      s = w.state,
      render = w.renderer.render,
      high = s.high
    let now = performance.now()
    const failures = []
    let tested = 0
    try {
      s.high = false
      w.renderer.render = () => {}
      for (const gate of rooms.filter(linkedGate)) {
        const home = hallId(gate.deck)
        if (s.id !== home) w.start(home)
        const { hall, rooms: sides } = gateFrames(gate)
        const lateral = tested % 2 ? 0.147 : -0.147
        const p = { ...insideDoor(hall, 0.807), yaw: hall.yaw, pitch: -0.15 }
        p.x += lateral * Math.cos(hall.yaw)
        Object.assign(s.view, p)
        w.render((now += 31.25))
        const leg = (key) => {
          s.keys.add(key)
          for (let i = 0; i < 17; i++) w.render((now += 31.25))
          s.keys.clear()
        }
        leg('KeyW')
        const entry = { ...s.view }
        const entered = s.id === gate.target
        const reverse =
          entered &&
          sides.some((a) => {
            const r = doorOffset(a, entry)
            return r.depth > 0.36 && r.depth < 0.55 && Math.abs(r.side + lateral) < 0.22
          })
        leg('KeyS')
        if (
          !entered ||
          !reverse ||
          s.id !== home ||
          Math.hypot(s.view.x - p.x, s.view.z - p.z) > 0.28 ||
          Math.abs(s.view.pitch - p.pitch) > 0.001 ||
          Math.cos(s.view.yaw - p.yaw) < 0.99999
        ) {
          failures.push([gate.key, gate.target, entered, reverse, entry, s.id, { ...s.view }])
        }
        tested++
      }
      // Real walk from the open deck past the neighbouring outside window,
      // down the transverse passage, around the bulkhead and into the room.
      const smoke = rooms.find((c) => c.kind === 'engineers')
      const gate = rooms.find(
        (c) => deckPortal(c) && c.deck === 0 && c.side === 1 && Math.abs(c.x - smoke.x - smoke.w) < 0.001,
      )
      const {
        hall,
        rooms: [outside],
      } = gateFrames(gate)
      w.start('boat')
      Object.assign(s.view, insideDoor(outside, 1.31), { yaw: 0, pitch: 0 })
      w.render((now += 31.25))
      function walk(yaw, metres) {
        s.view.yaw = yaw
        s.keys.add('KeyW')
        const duration = metres / pace.walk
        const n = Math.ceil(duration * 32)
        for (let i = 0; i < n; i++) w.render((now += (duration * 1000) / n))
        s.keys.clear()
      }
      walk(0, 1.31 + hall.z - 6.22)
      if (s.id !== 'hall0' || s.current || Math.abs(s.view.z - 6.22) > 0.1)
        failures.push(['landing', s.id, { ...s.view }])
      walk(Math.PI / 2, gate.x - smoke.x)
      walk(Math.PI, 2.61)
      if (s.current?.key !== smoke.key) failures.push(['smoke room', s.id, s.current?.key, { ...s.view }])
      walk(0, 2.61)
      walk(-Math.PI / 2, gate.x - smoke.x)
      walk(Math.PI, hall.z - 6.22 + 1.23)
      if (s.id !== 'boat' || Math.abs(s.view.x - outside.x) > 0.1)
        failures.push(['back on deck', s.id, { ...s.view }])
    } finally {
      w.renderer.render = render
      s.high = high
      s.keys.clear()
    }
    return { tested, failures }
  })
  console.log('Gangtüren', result.tested, 'Hin- und Rückwege', result.tested * 2)
  assert.equal(result.tested, 74)
  assert.deepEqual(result.failures, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
