// Cold mobile start. BASELINE points at a second built directory for an optional A/B run.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// At 250 kbit/s the last textures can spend over 12 s in the browser queue.
const slow = process.argv.includes('--slow')
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
async function measure(outDir, baseline) {
  const server = await preview({
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  })
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  try {
    page.setDefaultTimeout(slow ? 150000 : 95000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 80,
      downloadThroughput: slow ? 31250 : 625000,
      uploadThroughput: 200000,
    })
    await page.addInitScript(() => {
      document.addEventListener('click', () => (window.tapped = performance.now()), {
        capture: true,
        once: true,
      })
      // Record the first actual onscreen draw in the walk, excluding shader warmup.
      const gl = WebGL2RenderingContext.prototype
      for (const key of ['drawArrays', 'drawElements', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = gl[key]
        gl[key] = function (...args) {
          const result = draw.apply(this, args)
          if (
            this.canvas.id === 'world' &&
            !document.getElementById('hud').hidden &&
            !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
          ) {
            window.walkDrawn ??= performance.now()
            gl[key] = draw
          }
          return result
        }
      }
    })
    const stats = () =>
      page.evaluate(() => {
        const files = performance.getEntriesByType('resource')
        return {
          ms: Math.round(performance.now()),
          bytes: files.reduce((n, r) => n + r.encodedBodySize, 0),
          faces: files.filter((r) => r.name.includes('/heads/')).length,
        }
      })
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/', { waitUntil: 'commit' })
    await page.waitForSelector('#home.preparing')
    const menu = await stats()
    await page.tap('#home [data-action=tour]')
    await page.waitForFunction(
      () =>
        window.walkDrawn &&
        !document.querySelector('#fitting.show') &&
        document.getElementById('busy').hidden,
    )
    const walk = await stats()
    const timing = await page.evaluate(() => {
      const files = performance.getEntriesByType('resource')
      const textures = files.filter((r) => r.name.includes('/mobile/') && r.name.endsWith('.webp'))
      const renderer = files.filter((r) => r.name.includes('/voyage-'))
      const main = files.find((r) => r.name.includes('/main-'))
      return {
        rendererRequests: renderer.length,
        rendererStart: Math.round(renderer[0]?.startTime - window.tapped),
        rendererDownloaded: Math.round(renderer[0]?.responseEnd - window.tapped),
        firstTexture: Math.round(Math.min(...textures.map((r) => r.startTime)) - window.tapped),
        mainToTexture: Math.round(Math.min(...textures.map((r) => r.startTime)) - main.responseEnd),
        lastTexture: Math.round(Math.max(...textures.map((r) => r.responseEnd)) - window.tapped),
        firstDraw: Math.round(window.walkDrawn - window.tapped),
        textures: textures.length,
        unique: new Set(textures.map((r) => r.name)).size,
      }
    })
    console.log(outDir, { menu, walk, timing })
    assert.deepEqual(errors, [])
    assert.match(await page.innerText('#location'), /Freitreppe/)
    if (!baseline) {
      assert.equal(walk.faces, 0)
      assert.equal(timing.rendererRequests, 1)
      assert.ok(timing.rendererStart >= 0 && timing.rendererStart <= timing.firstTexture)
      assert.equal(timing.textures, 9)
      assert.equal(timing.unique, timing.textures)
      assert.ok(timing.firstTexture >= 0 && timing.lastTexture <= timing.firstDraw + 1)
      await page.waitForFunction(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('/audio/')),
      )
    }
  } finally {
    await page.close()
    await server.close()
  }
}
try {
  if (process.env.BASELINE) await measure(process.env.BASELINE, true)
  await measure('dist', false)
} finally {
  await browser.close()
}
