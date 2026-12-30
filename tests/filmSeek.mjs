import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        channel: process.env.BROWSER || 'msedge',
        args: ['--ignore-gpu-blocklist'],
      })
try {
  const page = await browser.newPage({
    viewport: { width: 780, height: 440 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home [data-action=movie]')
  await page.waitForFunction(() => window.qa?.world.state.id === 'film')
  await page.keyboard.press('Space')
  await page.evaluate(() => {
    const bar = document.querySelector('#scrub')
    bar.value = '7.25'
    bar.dispatchEvent(new Event('input'))
  })
  await page.waitForFunction(() => !qa.world.fitting)
  assert.equal(await page.evaluate(() => qa.world.state.filmTime), 7.25)
  const idle = await page.evaluate(async () => {
    const world = qa.world
    const present = world.present
    let calls = 0
    world.present = (...args) => {
      calls++
      return present(...args)
    }
    await new Promise((resolve) => setTimeout(resolve, 700))
    calls = 0
    await new Promise((resolve) => setTimeout(resolve, 2000))
    world.present = present
    return calls
  })
  console.log('Paused film presentations in two seconds', idle)
  assert.equal(idle, 0)
  const sample = await page.evaluate(async () => {
    const w = qa.world,
      bar = document.querySelector('#scrub')
    const frame = () => w.renderer.info.render.frame
    const before = frame()
    const start = performance.now()
    for (let n = 1; n <= 12; n++) {
      bar.value = String(13 + n / 10)
      bar.dispatchEvent(new Event('input'))
    }
    const synchronous = frame() - before,
      ms = performance.now() - start
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
    return { synchronous, ms, total: frame() - before, time: w.state.filmTime, paused: w.state.paused }
  })
  console.log(sample)
  assert.equal(sample.synchronous, 0)
  assert.ok(sample.total > 0)
  assert.equal(sample.time, 14.2)
  assert.equal(sample.paused, true)
  await page.focus('#scrub')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => qa.world.state.filmTime === 24.2, null, { timeout: 3000 })
  const before = await page.evaluate(() => qa.world.renderer.info.render.frame)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction((n) => qa.world.renderer.info.render.frame > n, before, { timeout: 3000 })
  assert.equal(await page.evaluate(() => qa.world.state.filmTime), 24.2)
  assert.equal(await page.textContent('#filmClock'), '0:24 / 1:20')
  assert.equal(await page.getAttribute('#scrub', 'aria-valuetext'), '24 von 80 Sekunden')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const layout = await page.evaluate(() => {
      const bar = document.querySelector('#scrub').getBoundingClientRect()
      const clock = document.querySelector('#filmClock').getBoundingClientRect()
      const buttons = Array.from(document.querySelectorAll('#cinema button'), (b) =>
        b.getBoundingClientRect(),
      )
      return {
        width: bar.width,
        height: bar.height,
        fits:
          bar.right <= clock.left &&
          clock.right <= innerWidth &&
          buttons.every(
            (b) =>
              b.width >= 44 &&
              b.height >= 44 &&
              b.top >= bar.bottom &&
              b.left >= 0 &&
              b.right <= innerWidth &&
              b.top === buttons[0].top,
          ),
      }
    })
    console.log(width, layout)
    assert.ok(layout.fits && layout.width >= width / 2 && layout.height >= 44)
  }
  await page.keyboard.press('p')
  await page.waitForSelector('#photo:visible')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#photo', { state: 'hidden' })
  assert.equal(await page.evaluate(() => qa.world.state.filmTime), 24.2)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => qa.world.state.filmTime > 24.3, null, { timeout: 3000 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
