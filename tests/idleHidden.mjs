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
  // Emulate a web view that keeps scheduling frames in the background.
  const visibility = (hidden) =>
    page.evaluate((hidden) => {
      if (hidden) Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      else delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  // Hold the tab out of view after the first rendered frame, during
  // the four-second window where a reload must still trigger recovery.
  await page.waitForFunction(() =>
    performance.getEntriesByType('resource').some((r) => r.name.includes('/audio/')),
  )
  await visibility(true)
  await measure(300)
  const hidden = await measure(2000)
  await measure(2300)
  const marked = await page.evaluate(() => !!sessionStorage.getItem('titanic.1912.startingWalk'))
  await visibility(false)
  const resumed = await measure(900)
  console.log(phone ? 'WebKit phone' : 'Edge laptop', { hidden, marked, resumed })
  assert.deepEqual(errors, [])
  if (!process.argv.includes('--baseline')) {
    assert.equal(hidden, 0)
    assert.ok(resumed > 2)
    if (phone) {
      assert.ok(marked)
      await page.waitForFunction(() => !sessionStorage.getItem('titanic.1912.startingWalk'), null, {
        timeout: 10000,
      })
    }
  }
} finally {
  await browser.close()
}
