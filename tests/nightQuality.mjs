import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.selectOption('#graphics', 'eco')
  await page.reload()
  assert.equal(await page.inputValue('#graphics'), 'eco')
  await page.uncheck('#sound')
  await page.tap('#start')
  const width = (n) => page.waitForFunction((w) => document.querySelector('#ocean').width === w, n)
  await page.waitForSelector('#pause:visible')
  await width(360)
  await page.waitForTimeout(2200)
  await page.tap('#pause')
  const info = await page.innerText('#renderInfo')
  assert.match(info, /FPS · 360 × 740 Pixel/)
  assert.ok(parseInt(info.split(' ')[1]) <= 31)
  await page.tap('#photoOpen')
  await width(576)
  await page.setViewportSize({ width: 740, height: 360 })
  await width(1184)
  await page.tap('#photoBack')
  await page.tap('#resume')
  await width(740)
  await page.tap('#pause')
  await page.selectOption('#graphics', 'sharp')
  await page.tap('#resume')
  await width(1184)
  // Simulate sustained frame pressure without depending on the host GPU.
  await page.tap('#pause')
  await page.selectOption('#graphics', 'auto')
  await page.evaluate(() => {
    const request = window.requestAnimationFrame.bind(window)
    let stamp = performance.now()
    window.requestAnimationFrame = (cb) => request(() => cb((stamp += 40)))
  })
  await page.tap('#resume')
  await width(Math.floor(740 * (1.6 * 0.69)))
  await page.keyboard.press('p')
  await width(1184)
  await page.keyboard.press('Escape')
  await width(Math.floor(740 * (1.6 * 0.69)))
  assert.deepEqual(errors, [])
  console.log('Eco, full photo resolution, screen rotation and sharp mode OK', info)
} finally {
  await browser.close()
}
