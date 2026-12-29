import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

// Simulate a moving toolbar, then rotate the real browser viewport.
const browser =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const laptop = process.argv.includes('--laptop')
  const viewport = laptop ? { width: 1366, height: 768 } : { width: 393, height: 852 }
  const page = await browser.newPage({
    isMobile: !laptop,
    hasTouch: !laptop,
    viewport,
    deviceScaleFactor: laptop ? 1 : 3,
  })
  if (laptop)
    await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 }))
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await page.click('#home.preparing [data-action=tour]')
  await page.waitForSelector(laptop ? '#hud:visible' : '#stick:visible')
  await page.waitForSelector('#fitting.show', { state: 'hidden' })
  if (laptop) {
    await page.keyboard.press('m')
    await page.waitForSelector('dialog[open]')
  }
  const result = await page.evaluate(async () => {
    const initial = innerHeight
    const canvas = document.querySelector('#world')
    const ratio = canvas.width / innerWidth
    const original = Object.getOwnPropertyDescriptor(window, 'innerHeight')
    // A canvas size change clears the image. Even a paused scene needs a new onscreen draw.
    window.painted = 0
    const gl = WebGL2RenderingContext.prototype
    for (const method of ['drawArrays', 'drawElements']) {
      const draw = gl[method]
      gl[method] = function (...args) {
        const result = draw.apply(this, args)
        if (
          this.canvas === canvas &&
          canvas.height !== window.painted &&
          !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
        )
          window.painted = canvas.height
        return result
      }
    }
    let writes = 0
    const observer = new MutationObserver((records) => (writes += records.length))
    observer.observe(canvas, { attributes: true, attributeFilter: ['height'] })
    for (let i = 1; i <= 12; i++) {
      await new Promise((resolve) => setTimeout(resolve, 12))
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: initial - i * 5 })
      dispatchEvent(new Event('resize'))
    }
    window.finishBurst = () => {
      observer.disconnect()
      if (original) Object.defineProperty(window, 'innerHeight', original)
      else delete window.innerHeight
      return writes
    }
    return { ratio, expected: Math.floor(innerHeight * ratio) }
  })
  await page.waitForFunction(
    (h) => window.painted === h && document.querySelector('#world').height === h,
    result.expected,
  )
  const writes = await page.evaluate(() => window.finishBurst())
  await page.setViewportSize({ width: viewport.height, height: viewport.width })
  await page.waitForFunction(
    ({ width, height, ratio }) => {
      const canvas = document.querySelector('#world')
      return (
        canvas.width === height * ratio && canvas.height === width * ratio && window.painted === canvas.height
      )
    },
    { ...viewport, ratio: result.ratio },
  )
  console.log({ writes, ratio: result.ratio, finalHeight: result.expected })
  assert.deepEqual(errors, [])
  assert.ok(writes > 0 && writes <= 3)
} finally {
  await browser.close()
}
