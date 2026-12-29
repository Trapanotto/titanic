import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await page.isHidden('#checkpoints'))
  await page.uncheck('#sound')
  await page.tap('#late')
  await page.tap('#lantern')
  await page.tap('#use')
  await page.reload()
  await page.tap('#checkpoints summary')
  assert.equal(await page.innerText('#checkpointCount'), '1 / 5')
  await page.tap('[data-checkpoint="jacket"]')
  await page.waitForSelector('#pause:visible')
  assert.equal(await page.getAttribute('#lantern', 'aria-pressed'), 'true')
  assert.match(await page.innerText('#objective'), /Kabinentür/)
  assert.ok(await page.isHidden('#use'))
  assert.deepEqual(errors, [])
  console.log('Night checkpoint restores progress and lantern after reload')
} finally {
  await browser.close()
}
