import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 220))
  })
  const n = new Night(160)
  n.player = { x: -8, z: -16 }
  n.mustered = n.jacket = true
  n.act()
  n.advanceTo(68)
  await p.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(n, { yaw: 0, pitch: 0, lantern: false }),
  )
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#loadNight')
  await p.tap('#skip')
  await p.tap('#dawnOpen')
  await p.waitForSelector('#daybreak:visible')
  await p.waitForTimeout(700)
  if (process.env.DAWN_FRAME) await p.screenshot({ path: process.env.DAWN_FRAME })
  await p.focus('#daybreak')
  await p.keyboard.press('End')
  assert.equal(await p.inputValue('#daybreak'), '100')
  await p.tap('#dawnPlay')
  await p.waitForFunction(() => document.querySelector('#daybreak').valueAsNumber < 10)
  await p.setViewportSize({ width: 320, height: 640 })
  const download = p.waitForEvent('download')
  await p.tap('#dawnCard')
  const image = await download
  assert.equal(image.suggestedFilename(), 'Titanic-Morgengrauen.png')
  const png = await readFile(await image.path())
  assert.equal(png.readUInt32BE(16), 320)
  assert.equal(png.readUInt32BE(20), 640)
  assert.ok(png.length > 15000)
  assert.equal(await p.getAttribute('#dawnPlay', 'aria-pressed'), 'false')
  await p.tap('#dawnBack')
  await p.waitForSelector('#summary:visible')
  assert.deepEqual(errors, [])
  console.log('Dawn epilogue, light slider and return OK')
} finally {
  await browser.close()
}
