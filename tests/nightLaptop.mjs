import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.click('#start')
  await page.waitForSelector('#pause:visible')
  const size = () => page.locator('#ocean').evaluate((canvas) => [canvas.width, canvas.height])
  const live = await size()
  assert.ok(live[0] * live[1] <= 2073600 && live[0] > 0)
  await page.evaluate(() => {
    window.hiddenWrites = 0
    new MutationObserver((changes) => (window.hiddenWrites += changes.length)).observe(
      document.getElementById('instruments'),
      { subtree: true, attributes: true, attributeFilter: ['hidden', 'disabled'] },
    )
  })
  await page.waitForTimeout(2400)
  const writes = await page.evaluate(() => window.hiddenWrites)
  assert.ok(writes < 10, 'Repeated HUD mutations while stationary: ' + writes)
  await page.click('#pause')
  const info = await page.innerText('#renderInfo')
  assert.match(info, /FPS/)
  assert.ok(Number(info.split(' ')[1]) <= 31)
  await page.click('#photoOpen')
  await page.waitForFunction(() => document.getElementById('ocean').width === 2185)
  const photo = await size()
  assert.deepEqual(photo, [2185, 1228])
  assert.deepEqual(errors, [])
  console.log({ live, photo, info, writes })
} finally {
  await browser.close()
}
