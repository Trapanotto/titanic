import assert from 'node:assert/strict'
import { webkit } from 'playwright-core'

// Real WebKit with mobile input and a 393 x 852 viewport. This exercises the
// reload path, but cannot reproduce a physical device's memory limit.
const browser = await webkit.launch()
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    viewport: { width: 393, height: 852 },
  })
  p.setDefaultTimeout(60000)
  // The boat deck already shows the funnels before entering orbit.
  await p.addInitScript(() => {
    window.smokeSubmitted = false
    const gl = WebGL2RenderingContext.prototype
    const source = gl.shaderSource
    gl.shaderSource = function (shader, code) {
      if (code.includes('puffHash')) window.smokeSubmitted = true
      return source.call(this, shader, code)
    }
  })
  const errors = []
  const upgrades = []
  p.on('request', (r) => {
    if (/\.webp$/.test(r.url()) && !r.url().includes('/mobile/')) upgrades.push(r.url())
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('crash', () => errors.push('WebKit crashed'))
  const url = process.env.URL || 'http://127.0.0.1:4188/'
  await p.goto(url)
  const tour = p.locator('#home [data-action=tour]')
  await p.waitForSelector('#home.preparing')
  assert.match(await tour.innerText(), /Rundgang starten/i)
  // Simulate a reload before any main-module code can run, then start
  // fresh to test a separate interruption while the sky downloads.
  const script = '**/assets/main-*.js'
  await p.route(script, () => {})
  const loadingCode = p.waitForRequest(script)
  await tour.tap()
  await loadingCode
  await p.unroute(script)
  await p.reload()
  await p.waitForSelector('#home.preparing')
  assert.match(await tour.innerText(), /Sparmodus/i)
  await p.evaluate(() => sessionStorage.removeItem('titanic.1912.startingWalk'))
  await p.reload()
  await p.waitForSelector('#home.preparing')
  assert.match(await tour.innerText(), /Rundgang starten/i)
  const block = '**/mobile/sky.webp'
  await p.route(block, () => {})
  const request = p.waitForRequest(block)
  await tour.tap()
  await request
  await p.unroute(block)
  await p.reload()
  await p.waitForSelector('#home.preparing')
  assert.match(await tour.innerText(), /Sparmodus/i)
  await tour.tap()
  await p.waitForSelector('#stick:visible')
  await p.waitForFunction(() => !sessionStorage.getItem('titanic.1912.startingWalk'))
  assert.match(await p.innerText('#location'), /Bootsdeck/)
  assert.equal(await p.locator('#world').evaluate((c) => c.width), 393)
  assert.equal(await p.evaluate(() => window.smokeSubmitted), true)
  await p.tap('#more')
  await p.tap('#sheet [data-action=orbit]')
  await p.waitForSelector('#aboard:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  assert.equal(await p.evaluate(() => window.smokeSubmitted), true)
  await p.tap('#aboard')
  await p.waitForSelector('#stick:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  assert.match(await p.innerText('#location'), /Bootsdeck/)
  assert.deepEqual(upgrades, [])
  assert.deepEqual(errors, [])
  console.log('WebKit mobile reload, recovery walk, outside view and return OK')
} finally {
  await browser.close()
}
