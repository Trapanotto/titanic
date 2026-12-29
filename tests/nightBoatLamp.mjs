import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 850, height: 480 }, hasTouch: true })
  p.setDefaultTimeout(6500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 350))
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-boat')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('h')
  await p.waitForTimeout(450)
  if (process.env.LAMP_FRAME) await p.screenshot({ path: process.env.LAMP_FRAME })
  assert.deepEqual(errors, [])
  console.log('Lifeboat WebGL smoke test OK')
} finally {
  await browser.close()
}
