import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 520 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(new URL('?test&kabine=C41', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world.state.current?.number === 41 && !qa.world.fitting)
  const results = await page.evaluate(async () => {
    const { rooms, code } = await import('/src/manifest.ts')
    const w = qa.world,
      s = w.state
    const floor = s.floor
    const seats = new Map([['C41', floor.seats]])
    const samples = []
    for (const name of ['C45', 'C40', 'C41', 'C45', 'C40', 'C41']) {
      const c = rooms.find((r) => code(r) === name)
      const start = performance.now()
      await qa.go('hall3', c.key)
      const elapsed = performance.now() - start
      Object.assign(s.view, { x: c.x, z: c.z + c.dir * 0.79, yaw: 0, pitch: 0 })
      while (w.fitting && performance.now() - start < 8000) await new Promise(requestAnimationFrame)
      if (!seats.has(name)) seats.set(name, s.floor.seats)
      samples.push({
        name,
        elapsed,
        same: floor === s.floor,
        restoredSeats: seats.get(name) === s.floor.seats,
        current: s.current?.key === c.key,
        blocks: s.floor.blocks.length,
      })
    }
    await qa.go('hall2')
    if (s.floor === floor) throw new Error('C-deck collision map leaked into B deck')
    return samples
  })
  console.table(results)
  assert.ok(results.every((r) => r.same && r.current && r.restoredSeats))
  assert.equal(results.at(-1).blocks, results[2].blocks)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
