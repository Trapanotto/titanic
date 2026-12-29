import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      isMobile: phone,
      hasTouch: phone,
      viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
    })
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
      Object.defineProperty(navigator, 'deviceMemory', { value: 4 })
    })
    const urls = []
    p.on('request', (r) => urls.push(r.url()))
    p.setDefaultTimeout(30000)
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
      await p.click('#home [data-action=tour]')
      await p.waitForSelector('#hud:visible')
      await p.waitForSelector('#fitting.show', { state: 'hidden' })
      assert.match(await p.innerText('#location'), /Freitreppe/)
    }
    await p.close()
  }
} finally {
  await browser.close()
}
