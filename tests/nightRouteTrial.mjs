import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.selectOption('#pace', '10')
  await p.tap('#shortScenes summary')
  await p.tap('#rescueStart')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('m')
  const saved = () => p.evaluate(() => localStorage.getItem('titanic.1912.night.pause.v1'))
  const before = await saved()
  assert.ok(before)
  await p.tap('#routeTrial summary')
  await p.waitForSelector('#routeResult:text("Steuerbord")')
  assert.equal(await p.locator('#routeLeg option').count(), 7)
  await p.selectOption('#routeLeg', '6')
  await p.waitForSelector('#routeChart polyline')
  if (process.env.ROUTE_FRAME) await p.locator('#routeTrial').screenshot({ path: process.env.ROUTE_FRAME })
  await p.focus('#routeDelay')
  await p.keyboard.press('End')
  await p.waitForSelector('#routeResult.tight')
  assert.doesNotMatch(await p.innerText('#routeResult'), /Einstieg an/)
  await p.keyboard.press('Home')
  await p.waitForSelector('#routeResult:text("Reserve")')
  assert.equal(await saved(), before)
  await p.tap('#mapResume')
  await p.waitForSelector('#use:text("Weste anlegen")')
  assert.deepEqual(errors, [])
  console.log('Seven-leg rehearsal leaves the real rescue intact')
} finally {
  await browser.close()
}
