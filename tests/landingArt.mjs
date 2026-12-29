import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

// The default staircase view needs the two upper works. A map jump to Deck D
// must fetch and display the lower pair, keeping all four originals shared.
const browser =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const laptop = process.argv.includes('--laptop')
  const p = await browser.newPage({
    isMobile: !laptop,
    hasTouch: !laptop,
    viewport: laptop ? { width: 1366, height: 768 } : { width: 393, height: 852 },
    deviceScaleFactor: laptop ? 1 : 3,
  })
  if (laptop)
    await p.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 }))
  p.setDefaultTimeout(60000)
  const errors = [],
    requests = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (/WebGL: INVALID|GL_INVALID|THREE.WebGLRenderer: Texture/.test(m.text())) errors.push(m.text())
  })
  p.on('request', (r) => {
    const file = new URL(r.url()).pathname.split('/').pop()
    if (/^(bangor|longbridge|emigrant|landscape)\.jpg$/.test(file)) requests.push(file)
  })
  await p.addInitScript(() => {
    window.uploads = []
    const gl = WebGL2RenderingContext.prototype
    for (const key of ['texImage2D', 'texSubImage2D']) {
      const original = gl[key]
      gl[key] = function (...args) {
        const result = original.apply(this, args)
        const image = args.at(-1)
        if (image instanceof HTMLImageElement && [1920, 1200].includes(image.naturalWidth))
          uploads.push(image.naturalHeight)
        return result
      }
    }
  })
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await p.click('#home.preparing [data-action=tour]')
  await p.waitForSelector(laptop ? '#hud:visible' : '#stick:visible')
  const upper = ['bangor.jpg', 'longbridge.jpg']
  await p.waitForFunction(() => uploads.includes(1236) && uploads.includes(636))
  assert.deepEqual(requests.slice().sort(), upper)
  const jump = async (deck) => {
    await p.keyboard.press('m')
    await p.click('[data-deck="' + deck + '"]')
    if (deck === 1) await p.click('[data-place=stairs]')
    else await p.locator('button[data-room]').filter({ hasText: 'Große Freitreppe' }).first().click()
    await p.waitForSelector('dialog[open]', { state: 'hidden' })
    await p.waitForSelector('#fitting.show', { state: 'hidden' })
  }
  // Hold one lower painting on the network. Its neighbour must still appear.
  let release
  const held = new Promise((resolve) => (release = resolve))
  await p.route('**/emigrant.jpg', (route) => held.then(() => route.continue()))
  try {
    await jump(4)
    await p.waitForFunction(() => uploads.includes(928))
    assert.equal(await p.evaluate(() => uploads.includes(931)), false)
  } finally {
    release()
  }
  await p.waitForFunction(() => uploads.includes(931))
  await jump(1)
  await jump(4)
  assert.deepEqual(requests.slice().sort(), [...upper, 'emigrant.jpg', 'landscape.jpg'].sort())
  assert.deepEqual(errors, [])
  console.log({ requests, uploads: await p.evaluate(() => uploads) })
} finally {
  await browser.close()
}
