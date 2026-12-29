import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 680, height: 440 }, hasTouch: true })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype,
      draw = gl.drawElementsInstanced
    window.breaths = window.pixels = 0
    const programs = new WeakMap()
    gl.drawElementsInstanced = function (...args) {
      if (args[1] !== 6) return draw.apply(this, args)
      const program = this.getParameter(this.CURRENT_PROGRAM)
      if (!programs.has(program)) programs.set(program, this.getAttribLocation(program, 'cloud') >= 0)
      if (!programs.get(program)) {
        return draw.apply(this, args)
      }
      window.breaths++
      // Compare immediately before and after this draw so ocean motion and UI
      // cannot produce a false positive. Stop synchronous reads after detection.
      if (window.pixels > 300 || args[4] < 8 || window.breaths % 5) return draw.apply(this, args)
      const read = () => {
        const w = this.drawingBufferWidth,
          h = this.drawingBufferHeight
        const data = new Uint8Array(w * h * 4)
        this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, data)
        return data
      }
      const before = read()
      draw.apply(this, args)
      const after = read()
      let changed = 0
      for (let i = 0; i < before.length; i += 4) if (after[i] - before[i] > 8) changed++
      window.pixels = Math.max(window.pixels, changed)
    }
  })
  for (const [id, reduce] of [
    ['deck', false],
    ['boat', false],
    ['deck', true],
    ['library', false],
  ]) {
    await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
    await page.uncheck('#sound')
    await page.tap('#shortScenes summary')
    await page.tap('#scene-' + id)
    await page.waitForSelector('#pause:visible')
    const clear = async () => {
      await page.evaluate(() => {
        window.breaths = 0
      })
      await page.evaluate(async () => {
        for (let i = 0; i < 15; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
      })
      assert.equal(await page.evaluate(() => window.breaths), 0)
    }
    if (reduce || id === 'library') await clear()
    else {
      await page.waitForFunction(() => window.pixels > 300)
      console.log(id, await page.evaluate(() => window.pixels), 'visible breath pixels')
      if (process.env.BREATH_DIR) await page.screenshot({ path: process.env.BREATH_DIR + '/' + id + '.png' })
      if (id === 'deck') {
        await page.tap('#glasses')
        await page.waitForSelector('#lower:visible')
        await clear()
        await page.tap('#lower')
        await page.waitForFunction(() => window.breaths > 0)
        await page.keyboard.press('p')
        await page.waitForSelector('#photoBar:visible')
        await page.evaluate(() => {
          window.breaths = 0
          const zoom = document.querySelector('#photoZoom')
          zoom.value = '2'
          zoom.dispatchEvent(new Event('input'))
        })
        assert.equal(await page.evaluate(() => window.breaths), 0)
        await page.tap('#photoBack')
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('Breath visible outdoors, clear indoors, in binoculars and with reduced motion')
} finally {
  await browser.close()
}
