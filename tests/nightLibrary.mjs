import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 810, height: 470 }, hasTouch: true })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const n = new Night(160)
  n.jacket = true
  n.player = { x: 0, z: 4 }
  await p.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(n, { yaw: Math.PI / 2, pitch: -0.07, lantern: false }),
  )
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#loadNight')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.down('w')
  await p.waitForSelector('#zone:text("Lesesalon")')
  await p.waitForTimeout(620)
  await p.keyboard.up('w')
  if (process.env.LIBRARY_FRAME) await p.screenshot({ path: process.env.LIBRARY_FRAME })
  await p.tap('#assist')
  await p.waitForSelector('#use:text("Glocke läuten")')
  assert.deepEqual(errors, [])
  console.log('Walk into library and guide back to bell OK')
} finally {
  await browser.close()
}
