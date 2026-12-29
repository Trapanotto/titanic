import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  const n = new Night(160)
  n.player = { x: 3.06, z: 13.25 }
  await page.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(n, { yaw: -Math.PI / 2, pitch: 0.25, lantern: false }),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.click('#loadNight')
  await page.waitForSelector('#pause:visible')
  await page.keyboard.press('h')
  await page.waitForTimeout(550)
  if (process.env.PORT_FRAME) await page.screenshot({ path: process.env.PORT_FRAME })
  assert.deepEqual(errors, [])
  console.log('Cabin window WebGL smoke test OK')
} finally {
  await browser.close()
}
