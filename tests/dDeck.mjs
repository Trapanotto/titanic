import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
p.on('pageerror', (e) => {
  console.log(e)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await mkdir('qa-runs/DD', { recursive: true })
const snap = async (name) => {
  await p.waitForTimeout(371)
  await p.screenshot({ path: 'qa-runs/DD/' + name + '.jpg', quality: 93 })
}
async function locate(x, z, yaw, pitch = -0.07) {
  await p.evaluate(
    (q) => {
      const s = qa.world.state
      if (!s.floor.clear(q.x, q.z)) throw Error('blocked ' + JSON.stringify(q))
      Object.assign(s.view, q)
    },
    { x, z, yaw, pitch },
  )
}
async function walk(key, id, z, dir) {
  await p.keyboard.down(key)
  try {
    await p.waitForFunction(
      ({ id, z, dir }) => {
        const s = qa.world.state
        return s.id === id && (s.view.z - z) * dir > 0
      },
      { id, z, dir },
      { timeout: 12000 },
    )
  } finally {
    await p.keyboard.up(key)
  }
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&treppe=D')
  await p.getByText('Freitreppe · D-Deck').click()
  await p.waitForFunction(() => window.qa?.world.state.floor.tier === 3)
  await snap('stair')
  await locate(0.05, 2.38, Math.PI, -0.088)
  await snap('across')
  await walk('w', 'reception', 5.84, -1)
  await snap('salon')
  await locate(0, 3.15, Math.PI)
  await snap('back')
  await walk('w', 'stairs', 4.88, -1)
  await walk('s', 'reception', 6.16, -1)
  await p.evaluate(() => {
    window.originFloor = qa.world.state.floor
  })
  for (const side of [-1, 1]) {
    await locate(side * 3.78, -2.41, 0)
    await snap('closed' + side)
    await locate(side * 3.78, -6.26, 0)
    await snap('opened' + side)
    await walk('w', 'dining', -12.92, 1)
    await snap('tables' + side)
    await walk('s', 'reception', -6.39, 1)
    assert.ok(await p.evaluate(() => window.originFloor === qa.world.state.floor))
  }
  const result = await p.evaluate(async () => {
    const start = performance.now()
    for (let i = 0; i < 34; i++) await new Promise(requestAnimationFrame)
    return { ms: (performance.now() - start) / 34, render: qa.world.renderer.info.render }
  })
  console.log('D connected', result)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
