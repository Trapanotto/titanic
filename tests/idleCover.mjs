import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

// Returning visitors can restore preferences before starting the tour.
// Count requests from the page, excluding Playwright's isolated world.
const phone = process.env.BROWSER === 'webkit'
const browser = phone ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({
    isMobile: phone,
    hasTouch: phone,
    viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
  })
  p.setDefaultTimeout(60000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    localStorage.setItem('titanic.1912.settings', '{}')
    const old = window.requestAnimationFrame.bind(window)
    window.framesRequested = 0
    window.requestAnimationFrame = (fn) => {
      window.framesRequested++
      return old(fn)
    }
  })
  const idle = async (label) => {
    const count = await p.evaluate(async () => {
      const start = framesRequested
      await new Promise((resolve) => setTimeout(resolve, 2000))
      return framesRequested - start
    })
    console.log(label, count)
    assert.equal(count, 0)
  }
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/', { waitUntil: 'networkidle' })
  await p.waitForSelector('#home.sailing')
  await idle('returning')
  const motion = p.locator('#home [data-action=motion]')
  if (process.argv.includes('--animate-first')) {
    const sky = '**/sky*.webp'
    let resume
    const hold = new Promise((resolve) => {
      resume = resolve
    })
    await p.route(sky, async (route) => {
      await hold
      await route.continue()
    })
    const pending = p.waitForRequest(sky)
    await motion.click()
    await pending
    await p.evaluate(() => new Promise((resolve) => setTimeout(resolve, 1000)))
    try {
      await idle('waiting for sky')
    } finally {
      resume()
    }
    await p.waitForSelector('#home.sailing.arrived')
    await p.click('#home [data-action=settings]')
    await p.waitForSelector('dialog[open]')
    await p.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300)))
    await idle('settings over animation')
    await p.keyboard.press('Escape')
    await p.waitForFunction((start) => framesRequested > start + 4, await p.evaluate(() => framesRequested))
    await motion.click()
  }
  await p.click('#home [data-action=tour]')
  await p.waitForSelector('#hud:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  await p.waitForFunction(() => !sessionStorage.getItem('titanic.1912.startingWalk'))
  assert.match(await p.innerText('#location'), /Bootsdeck/)
  if (phone) await p.click('#hud [data-action=back]')
  else {
    if (await p.evaluate(() => !!document.pointerLockElement)) {
      await p.keyboard.press('Escape')
      await p.waitForFunction(() => !document.pointerLockElement)
    }
    await p.keyboard.press('Escape')
  }
  await p.waitForSelector('#home.sailing:not(.arrived)')
  await idle('after walk')
  await motion.click()
  await p.waitForFunction((start) => framesRequested > start + 4, await p.evaluate(() => framesRequested))
  await motion.click()
  await p.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300)))
  await idle('after animation')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
