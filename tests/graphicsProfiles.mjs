// Test the actual drawing buffer and requests in the production build.
// This also exercises a cold scene launch after browsing the settings.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 540 },
      deviceScaleFactor: mobile ? 3 : 1,
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors = []
    const paths = []
    page.setDefaultTimeout(120000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => paths.push(new URL(request.url()).pathname))
    page.on('console', (message) => {
      if (/GL_INVALID|WebGL: INVALID|Shader Error/.test(message.text())) errors.push(message.text())
    })
    if (mobile)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
        Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
      })
    await page.goto(url)
    await page.click('#home [data-action=settings]')
    assert.equal(await page.inputValue('#quality'), 'auto')
    if (mobile) assert.equal(await page.inputValue('#rate'), '30')
    else await page.selectOption('#quality', '3')
    await page.click('dialog .close')
    assert.ok(!paths.some((path) => path.includes('/voyage-') || path.endsWith('.webp')))
    await page.click('#home [data-action=tour]')
    await page.waitForSelector('#minimap:visible')
    await page.waitForSelector('#fitting.show', { state: 'hidden' })
    const [w, h] = await page.locator('#world').evaluate((canvas) => [canvas.width, canvas.height])
    console.log(mobile ? 'phone' : 'ultra', w, h)
    if (process.env.CAPTURE)
      await page.screenshot({ path: 'qa-runs/' + (mobile ? 'phone' : 'ultra') + '-rebuild.jpg' })
    if (mobile) {
      assert.ok(w * h <= 1050000 && w >= 390)
      await page.waitForTimeout(3800)
      assert.equal(paths.filter((path) => path.startsWith('/mobile/')).length, 9)
      assert.ok(!paths.some((path) => path.startsWith('/heads/') || /^\/[^/]+\.webp$/.test(path)))
    } else {
      assert.deepEqual([w, h], [1296, 729])
      assert.ok(paths.some((path) => path.endsWith('head0.bin')))
      await page.keyboard.press('l')
      await page.selectOption('#quality', '0')
      await page.waitForFunction(() => document.querySelector('#world').width === 960)
      await page.selectOption('#quality', '3')
      await page.waitForFunction(() => document.querySelector('#world').width === 1296)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
