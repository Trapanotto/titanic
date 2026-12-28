import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 690 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.selectOption('#pace', '160')
  await page.tap('#late')
  await page.waitForSelector('#lantern:visible')
  assert.ok(
    await page.evaluate(() => document.querySelector('#pause').getBoundingClientRect().right <= innerWidth),
  )
  for (const time of ['02:00', '02:05', '02:08']) {
    await page.tap('#skip')
    await page.waitForFunction((t) => document.querySelector('#clock').textContent === t, time)
  }
  const brightness = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const canvas = document.createElement('canvas')
              canvas.width = 64
              canvas.height = 96
              const c = canvas.getContext('2d')
              c.drawImage(document.querySelector('#ocean'), 0, 0, 64, 96)
              const data = c.getImageData(12, 18, 40, 60).data
              let sum = 0
              for (let i = 0; i < data.length; i += 4) sum += data[i]
              resolve(sum / 2400)
            }),
          ),
        ),
    )
  assert.match(await page.innerText('#event'), /Stromausfall/)
  assert.ok(await page.isVisible('#lantern.needed'))
  const dark = await brightness()
  await page.tap('#lantern')
  const lit = await brightness()
  assert.doesNotMatch(await page.innerText('#event'), /Stromausfall/)
  console.log({ dark, lit })
  assert.ok(lit > dark + 2)
  await page.tap('#pause')
  await page.tap('#resume')
  assert.equal(await page.getAttribute('#lantern', 'aria-pressed'), 'true')
  await page.keyboard.press('l')
  assert.equal(await page.getAttribute('#lantern', 'aria-pressed'), 'false')
  await page.waitForSelector('#lantern.needed')
  for (const [width, height] of [
    [320, 690],
    [390, 844],
    [667, 375],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    const layout = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
      const lamp = rect('#lantern')
      const hint = rect('#event')
      const compass = rect('#compass')
      return {
        fits: rect('#pause').right <= innerWidth && rect('#stats').right <= lamp.left,
        accessible: lamp.width >= 44 && lamp.height >= 44,
        unobstructed: hint.bottom <= compass.top,
      }
    })
    assert.ok(Object.values(layout).every(Boolean), width + ' ' + JSON.stringify(layout))
    const before = await brightness()
    await page.keyboard.press('l')
    const after = await brightness()
    assert.ok(after > before + 2, width + ' ' + JSON.stringify({ before, after }))
    await page.keyboard.press('l')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
