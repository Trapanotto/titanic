import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const phone = process.env.BROWSER === 'webkit'
const browser = phone ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: phone ? 3 : 1,
    viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
  })
  p.setDefaultTimeout(105000)
  const errors = [],
    details = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('console', (msg) => {
    if (/INVALID_|OUT_OF_MEMORY|context lost/i.test(msg.text())) errors.push(msg.text())
  })
  p.on('request', (r) => {
    const path = new URL(r.url()).pathname
    if (!path.includes('/mobile/') && path.endsWith('.webp')) details.push(path.split('/').pop())
  })
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    const gl = WebGL2RenderingContext.prototype
    for (const name of ['drawArrays', 'drawElements']) {
      const draw = gl[name]
      gl[name] = function (...args) {
        const result = draw.apply(this, args)
        if (
          this.canvas.id === 'world' &&
          !document.querySelector('#hud').hidden &&
          !this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)
        ) {
          window.drawn = true
          gl[name] = draw
        }
        return result
      }
    }
    const upload = gl.texStorage2D
    window.sizes = []
    gl.texStorage2D = function (...args) {
      if (this.canvas.id === 'world' && window.walking) sizes.push(args[3])
      return upload.apply(this, args)
    }
  })
  let release
  const wait = new Promise((done) => {
    release = done
  })
  await p.route('**/yard.webp', async (route) => {
    if (!route.request().url().includes('/mobile/')) await wait
    await route.continue()
  })
  const pending = p.waitForRequest(
    (req) => req.url().endsWith('/yard.webp') && !req.url().includes('/mobile/'),
  )
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await p.click('#home.preparing [data-action=tour]')
  await p.waitForSelector('#hud:visible')
  await p.waitForFunction(
    () => window.drawn && document.querySelector('#busy').hidden && !document.querySelector('#fitting.show'),
  )
  assert.match(await p.innerText('#location'), /Bootsdeck/)
  assert.deepEqual(details, [])
  await p.evaluate(() => {
    window.walking = true
    window.interruptions = 0
    new MutationObserver(() => {
      if (document.querySelector('#fitting.show') || !document.querySelector('#busy').hidden)
        window.interruptions++
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] })
  })
  await pending
  await p.keyboard.down('w')
  await p.waitForFunction(
    () => {
      const view = JSON.parse(localStorage.getItem('titanic.1912.view'))
      return view?.id === 'boat' && view.x > -62.48
    },
    undefined,
    { timeout: 10000 },
  )
  await p.keyboard.up('w')
  assert.deepEqual(details, ['yard.webp'])
  release()
  await p.waitForFunction(() => sizes.includes(412))
  await p.waitForFunction(() =>
    performance
      .getEntriesByType('resource')
      .some((r) => r.name.endsWith('/coats.webp') && !r.name.includes('/mobile/')),
  )
  await p.waitForFunction(() => sizes.includes(1536))
  assert.equal(await p.evaluate(() => window.interruptions), 0)
  assert.match(await p.innerText('#location'), /Bootsdeck/)
  assert.equal(new Set(details).size, details.length)
  assert.deepEqual(errors, [])
  console.log(phone ? 'WebKit' : 'Edge', details, 'no loading overlay during upgrades')
} finally {
  await browser.close()
}
