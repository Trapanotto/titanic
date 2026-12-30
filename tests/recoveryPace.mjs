import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER || 'msedge', args: ['--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(90000)
  await page.addInitScript(() => {
    localStorage.setItem('titanic.1912.settings', JSON.stringify({ rate: 60 }))
  })
  await page.goto(new URL('?test&sparmodus=1', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world && !qa.world.fitting)
  const rates = await page.evaluate(() => ({
    budget: qa.world.state.rate,
    saved: JSON.parse(localStorage.getItem('titanic.1912.settings')).rate,
  }))
  console.log('Bildrate im Sparmodus', rates)
  assert.deepEqual(rates, { budget: 30, saved: 60 })
} finally {
  await browser.close()
}
