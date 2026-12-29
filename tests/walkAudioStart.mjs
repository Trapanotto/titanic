import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { effects } from '../src/clips.ts'
const browser =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      isMobile: phone,
      hasTouch: phone,
      viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
    })
    page.setDefaultTimeout(60000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const interrupt = process.argv.includes('--interrupt')
    await page.addInitScript((interrupt) => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
      const metrics = (window.metrics = { pending: 0, peak: 0, decoded: 0, started: [], early: [] })
      const request = window.fetch
      window.fetch = function (url, ...args) {
        const name = String(url).match(/audio\/([^/]+)\.mp3/)?.[1]
        if (name) {
          metrics.started.push(name)
          if (interrupt && metrics.started.length === 3) {
            queueMicrotask(() => {
              Object.defineProperty(document, 'hidden', { configurable: true, value: true })
              document.dispatchEvent(new Event('visibilitychange'))
            })
          }
          if (!window.drawn) metrics.early.push(name)
          metrics.peak = Math.max(++metrics.pending, metrics.peak)
        }
        return request.call(this, url, ...args)
      }
      const decode = AudioContext.prototype.decodeAudioData
      AudioContext.prototype.decodeAudioData = async function (...args) {
        const data = await decode.apply(this, args)
        metrics.decoded++
        metrics.pending--
        return data
      }
      for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const gl = WebGL2RenderingContext.prototype,
          draw = gl[method]
        gl[method] = function (...args) {
          const result = draw.apply(this, args)
          if (
            !window.drawn &&
            this.canvas.id === 'world' &&
            !document.querySelector('#hud').hidden &&
            !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
          )
            window.drawn = true
          return result
        }
      }
    }, interrupt)
    await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
    await page.click('#home.preparing [data-action=tour]')
    if (interrupt) {
      await page.waitForFunction(() => window.metrics.decoded >= 3)
      assert.equal(await page.evaluate(() => window.metrics.started.length), 3)
      // Returning to a visible tab must not override an explicit mute.
      const sound = page.locator('#hud [data-action=sound]').first()
      await sound.dispatchEvent('click')
      assert.equal(await sound.getAttribute('aria-label'), 'Ton einschalten')
      await page.evaluate(() => {
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await page.evaluate(() => new Promise(requestAnimationFrame))
      assert.equal(await page.evaluate(() => window.metrics.started.length), 3)
      await sound.dispatchEvent('click')
      assert.equal(await sound.getAttribute('aria-label'), 'Ton ausschalten')
    }
    await page.waitForFunction((count) => window.drawn && window.metrics.decoded >= count, effects.length)
    const data = await page.evaluate(() => window.metrics)
    console.log(phone ? 'phone' : 'laptop', {
      peak: data.peak,
      early: data.early.length,
      firstSteps: data.started.indexOf('step1') + 1,
      decoded: data.decoded,
    })
    if (!process.argv.includes('--baseline')) assert.equal(data.started.indexOf('step1'), 2)
    assert.deepEqual(data.started.sort(), [...effects].sort())
    assert.deepEqual(errors, [])
    if (!process.argv.includes('--baseline')) {
      assert.ok(data.peak <= 3)
      assert.deepEqual(data.early, [])
    }
    await page.close()
  }
} finally {
  await browser.close()
}
