import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const key = 'titanic.1912.startingWalk'
  for (const blocked of [false, true]) {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 3,
    })
    p.setDefaultTimeout(60000)
    const errors = []
    p.on('pageerror', (error) => errors.push(error.message))
    if (blocked)
      await p.addInitScript((key) => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (name, value) {
          if (name === key) throw new DOMException('Storage unavailable')
          return set.call(this, name, value)
        }
      }, key)
    await p.goto(process.env.URL || 'http://127.0.0.1:4188/')
    const tour = p.locator('#home.preparing [data-action=tour]')
    await tour.tap()
    await p.waitForSelector('#stick:visible')
    await p.waitForSelector('#fitting.show', { state: 'hidden' })
    const method = await p.evaluate(() => {
      const canvas = document.querySelector('#world')
      const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      if (extension) {
        extension.loseContext()
        return 'WEBGL_lose_context'
      }
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
      return 'synthetic event'
    })
    const retry = p.locator('dialog[open] [data-action=recover]')
    await retry.waitFor({ state: 'visible' })
    if (!blocked) {
      // The timer from the first frame must not clear a later loss.
      await p.waitForTimeout(4300)
      assert.ok(await p.evaluate((key) => sessionStorage.getItem(key), key))
    }
    await Promise.all([p.waitForEvent('domcontentloaded'), retry.tap()])
    await tour.waitFor({ state: 'visible' })
    assert.match(await tour.innerText(), /Sparmodus/)
    assert.equal(new URL(p.url()).searchParams.has('sparmodus'), blocked)
    assert.deepEqual(errors, [])
    console.log({ blocked, method })
    await p.close()
  }
} finally {
  await browser.close()
}
