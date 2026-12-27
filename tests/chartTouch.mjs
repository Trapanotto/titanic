import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=schwimmbad', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.tap('#more')
  await page.tap('#sheet [data-action=map]')
  await page.tap('[data-action=floorchart]')
  const canvas = page.locator('#ground canvas')
  const box = await canvas.boundingBox()
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  // Track a free spot on the pool deck. The original scale is 722 pixels
  // over the 13.176 m floor, in a 792 pixel high canvas.
  const k = ((box.height - 2) * 722) / 792 / 13.176
  const x = box.x + box.width / 2 - 3.71 * k,
    y = box.y + box.height / 2 - 4.85 * k
  const left = { id: 1, x: x - 25, y },
    right = { id: 2, x: x + 25, y }
  const sample = () =>
    canvas.evaluate(async (el) => {
      await new Promise(requestAnimationFrame)
      return el.toDataURL()
    })
  const home = await sample()
  await touch('touchStart', left)
  await touch('touchStart', left, right)
  const a = { ...left, x: x - 50 },
    b = { ...right, x: x + 50 }
  await touch('touchMove', a, b)
  await touch('touchEnd', a)
  const zoomed = await sample()
  assert.ok(zoomed !== home, 'pinch must magnify the plan')
  await touch('touchMove', { ...b, x: b.x + 20, y: b.y + 15 })
  await touch('touchEnd')
  assert.ok((await sample()) !== zoomed, 'remaining finger must pan')
  assert.ok(await page.isDisabled('[data-follow]'))
  await page.touchscreen.tap(x + 20, y + 15)
  assert.ok(await page.isEnabled('[data-follow]'), await page.textContent('#ground output'))
  const selected = await page.textContent('#ground output')
  await touch('touchStart', left)
  await touch('touchStart', left, right)
  await touch('touchEnd', right)
  await touch('touchEnd')
  assert.equal(await page.textContent('#ground output'), selected)
  await page.tap('[data-remember]')
  await page.tap('#minimap')
  await canvas.waitFor()
  const pinned = await sample()
  assert.notEqual(pinned, home, 'the saved point is visible on reopening')
  assert.equal(await page.locator('#ground optgroup option').count(), 1)
  const again = await canvas.boundingBox()
  await page.touchscreen.tap(x + again.x - box.x + 3, y + again.y - box.y + 2)
  assert.equal(await page.textContent('#ground output'), 'Markierung 1 · ' + selected)
  assert.ok(await page.isDisabled('[data-remember]'))
  await page.selectOption('#ground select', { label: 'F-Deck · Türkisches Bad' })
  assert.ok(await page.isDisabled('[data-follow]'))
  await page.selectOption('#ground select', 'pin/1')
  assert.equal(await page.textContent('#ground output'), 'Markierung 1 · ' + selected)
  assert.match(await page.textContent('#ground select option:checked'), /Schwimmbad/)
  await page.keyboard.press('w')
  await page.tap('[data-follow]')
  await page.waitForSelector('#routeName:visible')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
