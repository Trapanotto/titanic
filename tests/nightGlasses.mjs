import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const game = new Night(160)
  game.player = { x: 0, z: -16 }
  game.jacket = true
  const view = { yaw: 0.1, pitch: -0.04, lantern: false }
  await page.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(game, view),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#loadNight')
  await page.tap('#glasses')
  await page.waitForSelector('#lens:visible')
  assert.ok(await page.isHidden('#compass'))
  assert.ok(await page.isHidden('#stick'))
  await page.tap('#magnify')
  assert.equal(await page.innerText('#magnify'), '6×')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(350)
  await page.keyboard.up('ArrowRight')
  await page.tap('#horizon')
  await page.waitForSelector('#sighting:text("Dampfer gesichtet")')
  if (process.env.GLASSES_FRAME) await page.screenshot({ path: process.env.GLASSES_FRAME })
  await page.tap('#lower')
  await page.waitForSelector('#stick:visible')
  await page.keyboard.press('b')
  assert.equal(await page.innerText('#magnify'), '3×')
  await page.keyboard.press('z')
  assert.equal(await page.innerText('#magnify'), '6×')
  await page.tap('#pause')
  await page.tap('#resume')
  await page.waitForSelector('#pause:visible')
  assert.ok(await page.isHidden('#lens'))
  assert.deepEqual(errors, [])
  console.log('Binoculars touch, keys, zoom and pause OK')
} finally {
  await browser.close()
}
