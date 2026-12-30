import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const phone = process.env.BROWSER === 'webkit'
const browser = phone ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({
    viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
    deviceScaleFactor: phone ? 3 : 1,
    isMobile: phone,
    hasTouch: phone,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    const schedule = window.requestAnimationFrame.bind(window)
    window.framesRequested = 0
    window.requestAnimationFrame = (fn) => {
      window.framesRequested++
      return schedule(fn)
    }
  })
  await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await page.click('#home.preparing [data-action=tour]')
  await page.waitForSelector('#hud:visible')
  await page.waitForSelector('#fitting.show', { state: 'hidden' })
  const measure = (ms) =>
    page.evaluate(async (ms) => {
      const before = window.framesRequested
      await new Promise((resolve) => setTimeout(resolve, ms))
      return window.framesRequested - before
    }, ms)
  const counts = []
  for (const key of ['m', 'l']) {
    await page.keyboard.press(key)
    await page.waitForSelector(key === 'm' ? '#finder' : '#quality')
    await measure(700)
    const paused = await measure(2000)
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog[open]', { state: 'hidden' })
    const resumed = await measure(700)
    counts.push({ key, paused, resumed })
  }
  console.log(phone ? 'WebKit mobile' : 'Edge laptop', counts)
  assert.deepEqual(errors, [])
  for (const { paused, resumed } of counts) {
    assert.equal(paused, 0)
    assert.ok(resumed > 2)
  }
} finally {
  await browser.close()
}
