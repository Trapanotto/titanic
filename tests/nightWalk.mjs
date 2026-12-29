import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  p.setDefaultTimeout(6500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#nightControls summary')
  await p.check('#walkStick')
  await p.reload()
  assert.ok(await p.isChecked('#walkStick'))
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.tap('#use')
  await p.touchscreen.tap(195, 606)
  await p.waitForSelector('#assist[aria-pressed="true"]')
  if (process.env.WALK_FRAME) await p.screenshot({ path: process.env.WALK_FRAME })
  await p.waitForSelector('#assist[aria-pressed="false"]')
  await p.tap('#pause')
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(saved.z < 9 && saved.z > 7.5 && Math.abs(saved.x) < 0.3, JSON.stringify(saved))
  await p.tap('#resume')
  await p.waitForSelector('#pause:visible')
  await p.touchscreen.tap(195, 300)
  await p.waitForSelector('#event:text("Kein freier Weg")')
  await p.keyboard.press('m')
  await p.selectOption('#mapStop', '1')
  assert.match(await p.innerText('#nightMap'), /Gästebuch/)
  await p.tap('#mapGuide')
  await p.waitForSelector('#readBook:visible')
  await p.waitForSelector('#assist[aria-pressed="false"]')
  assert.match(await p.innerText('#zone'), /Lesesalon/i)
  assert.deepEqual(errors, [])
  console.log('Touch walk, persistence and invalid destination OK')
} finally {
  await browser.close()
}
