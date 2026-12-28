import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 740 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.keyboard.press('m')
  assert.ok(await page.isHidden('#escapePlan'))
  await page.uncheck('#sound')
  await page.click('#late')
  await page.waitForSelector('#pause:visible')
  await page.keyboard.press('m')
  await page.waitForSelector('#nightMap svg:visible')
  const plan = await page.textContent('#nightMap')
  assert.match(plan, /Rechts gesperrt/)
  assert.match(plan, /abgelegt/)
  assert.match(plan, /02:05/)
  assert.match(plan, /Kabine/)
  assert.equal(
    await page.locator('#nightMap svg').evaluate((el) => el.querySelectorAll('text').length > 8),
    true,
  )
  await page.keyboard.press('m')
  await page.tap('#use')
  await page.keyboard.press('m')
  await page.waitForSelector('#nightMap polyline:visible')
  assert.match(await page.textContent('#nightMap'), /Glocke läuten/)
  await page.tap('#mapGuide')
  await page.waitForSelector('#use:visible')
  assert.equal(await page.textContent('#use'), 'Glocke läuten')
  await page.tap('#skip')
  await page.waitForFunction(() => document.querySelector('#clock').textContent === '02:00')
  await page.tap('#pause')
  await page.tap('#escapePlan summary')
  assert.match(await page.textContent('#nightMap'), /cm Wasser/)
  await page.tap('#mapResume')
  await page.waitForSelector('#pause:visible')
  assert.deepEqual(errors, [])
  console.log('Evacuation plan, gate, water, launches, keyboard and touch OK')
} finally {
  await browser.close()
}
