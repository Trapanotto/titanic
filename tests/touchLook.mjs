import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  const finger = (id, x, y = 200) => ({ id, x, y })
  const state = () =>
    page.evaluate(() => {
      const s = qa.world.state
      return { yaw: s.view.yaw, distance: s.orbitDistance }
    })
  await page.goto(new URL('?test&raum=bruecke', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.tap('#more')
  await page.tap('#sheet [data-action=orbit]')
  await page.waitForFunction(() => qa.world.state.id === 'orbit')
  for (const liftFirst of [false, true]) {
    const a = finger(1, 320),
      b = finger(2, 500)
    const before = await state()
    await touch('touchStart', a)
    await touch('touchStart', a, b)
    const left = finger(1, 290),
      right = finger(2, 540)
    await touch('touchMove', left, right)
    await page.waitForFunction(
      (distance) => Math.abs(qa.world.state.orbitDistance - distance) < 0.01,
      (before.distance * 180) / 250,
      { timeout: 5000 },
    )
    const zoomed = await state()
    assert.ok(zoomed.distance < before.distance)
    assert.equal(zoomed.yaw, before.yaw)
    await touch('touchEnd', liftFirst ? left : right)
    const live = liftFirst ? right : left
    await touch('touchMove', finger(live.id, live.x + 40))
    await page.waitForFunction((yaw) => qa.world.state.view.yaw !== yaw, zoomed.yaw, { timeout: 5000 })
    const after = await state()
    assert.ok(Math.abs(after.yaw - zoomed.yaw + 0.24) < 0.001, JSON.stringify({ liftFirst, zoomed, after }))
    assert.equal(after.distance, zoomed.distance)
    await touch('touchEnd')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
