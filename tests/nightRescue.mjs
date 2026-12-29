import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true })
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#rescueStart')
  await p.waitForSelector('#clock:text("bis Abfahrt")')
  if (process.env.RESCUE_FRAME) await p.screenshot({ path: process.env.RESCUE_FRAME })
  await p.tap('#use')
  await p.waitForSelector('#clock:text("1/7")')
  await p.tap('#skip')
  await p.tap('#skip')
  await p.waitForSelector('#rescueRetry:visible')
  assert.match(await p.innerText('#summary'), /Das letzte Boot hat abgelegt/)
  assert.equal(await p.locator('#rescueReport time').count(), 1)
  await p.tap('#rescueRetry')
  await p.waitForSelector('#clock:text("0/7")')
  await p.tap('#pause')
  assert.equal(await p.locator('#rescueReport time').count(), 0)
  assert.equal(await p.locator('#chapters option').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Rescue departure deadline, checkpoints and retry OK')
} finally {
  await browser.close()
}
