import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const manual = process.argv.includes('--manual')
const slow = process.argv.includes('--slow')
const browser = await chromium.launch({ channel: 'msedge' })
try {
  for (const phone of process.argv.includes('--laptop') ? [false] : [false, true]) {
    const p = await browser.newPage({
      isMobile: phone,
      hasTouch: phone,
      viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
    })
    await p.addInitScript((linux) => {
      Object.defineProperty(navigator, 'hardwareConcurrency', {
        value: linux ? 8 : 4,
      })
      Object.defineProperty(navigator, 'deviceMemory', {
        value: linux ? 8 : 4,
      })
      if (linux) Object.defineProperty(navigator, 'platform', { value: 'Linux x86_64' })
    }, process.argv.includes('--linux'))
    if (manual && !phone)
      await p.addInitScript(() =>
        localStorage.setItem('titanic.1912.settings', JSON.stringify({ high: true, adaptive: false })),
      )
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const urls = []
    p.on('request', (r) => urls.push(r.url()))
    p.setDefaultTimeout(slow ? 160000 : 90000)
    if (slow || process.argv.includes('--throttle')) {
      const client = await p.context().newCDPSession(p)
      await client.send('Network.enable')
      await client.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 80,
        downloadThroughput: slow ? 125000 : 625000,
        uploadThroughput: 200000,
      })
    }
    await p.addInitScript(() => {
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const gl = WebGL2RenderingContext.prototype,
          original = gl[name]
        gl[name] = function (...args) {
          const ret = original.apply(this, args)
          if (
            !window.firstOnscreen &&
            this.canvas.id === 'world' &&
            !document.querySelector('#hud').hidden &&
            !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
          )
            window.firstOnscreen = performance.now()
          return ret
        }
      }
    })
    await p.goto((process.env.URL || 'http://127.0.0.1:4188/') + (phone ? '?sparmodus=1' : ''))
    await p.waitForSelector('#home.preparing')
    await p.waitForLoadState('networkidle')
    console.log(
      phone ? 'phone recovery' : 'budget laptop',
      await p.evaluate(() => ({
        resources: performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0),
        menuMs: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),
      })),
    )
    if (!process.argv.includes('--baseline')) {
      assert.ok(!urls.some((u) => /\.webp|assets\/(main|voyage)-/.test(u)))
      await p.click('#entryHelp')
      await p.waitForSelector('dialog[open]')
      await p.keyboard.press('Escape')
      await p.waitForSelector('dialog[open]', { state: 'hidden' })
      await p.evaluate(() => {
        window.walkStart = performance.now()
      })
      await p.click('#home [data-action=tour]')
      await p.waitForSelector('#hud:visible, #err:visible')
      if (await p.locator('#err').isVisible()) assert.fail(await p.innerText('#err'))
      await p.waitForSelector('#fitting.show', { state: 'hidden' })
      await p.waitForFunction(() => window.firstOnscreen && document.querySelector('#busy').hidden)
      console.log(
        'walk',
        await p.evaluate(() => ({
          ms: Math.round(window.firstOnscreen - window.walkStart),
          resources: performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0),
          heads: performance.getEntriesByType('resource').filter((r) => r.name.includes('/heads/')).length,
        })),
      )
      assert.match(await p.innerText('#location'), /Freitreppe/)
      if (!phone) {
        const desktop = await p.evaluate(() =>
          Array.from(
            document.querySelector('#coverTextures').content.querySelectorAll('link'),
            (link) => new URL(link.getAttribute('href'), location.href).href,
          ),
        )
        assert.equal(desktop.length, 9)
        for (const file of desktop) {
          const compact = file.replace(
            /(sky-small|[^/]+)\.webp$/,
            (_, name) => 'mobile/' + (name === 'sky-small' ? 'sky' : name) + '.webp',
          )
          assert.equal(urls.filter((url) => url === file).length, Number(manual), file)
          assert.equal(urls.filter((url) => url === compact).length, Number(!manual), compact)
        }
        assert.equal(
          urls.some((url) => url.includes('/heads/')),
          manual,
        )
        assert.equal(await p.locator('#stick').isVisible(), false)
        await p.keyboard.press('f')
        await p.waitForSelector('#hud.outside')
        await p.waitForSelector('#fitting.show', { state: 'hidden' })
        await p.keyboard.press('f')
        await p.waitForSelector('#hud.outside', { state: 'hidden' })
        await p.waitForSelector('#fitting.show', { state: 'hidden' })
        assert.match(await p.innerText('#location'), /Freitreppe/)
      }
      assert.deepEqual(errors, [])
    }
    await p.close()
  }
} finally {
  await browser.close()
}
