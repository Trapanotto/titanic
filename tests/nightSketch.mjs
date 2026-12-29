import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  const n = new Night()
  n.sketchHunt = true
  for (const player of [
    { x: 2, z: 11 },
    { x: -1, z: 0 },
  ]) {
    n.player = player
    n.collectSketch()
  }
  n.player = { x: 4, z: -22 }
  await p.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(n, { yaw: 0, pitch: -0.3, lantern: false }),
  )
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.check('#sketchHunt')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.down('d')
  await p.waitForSelector('#findSketch:visible')
  await p.keyboard.up('d')
  await p.keyboard.press('e')
  await p.waitForSelector('#album[open]')
  assert.equal(await p.textContent('#sketchCount'), '1 / 3')
  assert.equal(await p.locator('#sketchPages svg').count(), 1)
  assert.ok(await p.isHidden('#sketchEnding'))
  await p.reload()
  await p.uncheck('#sound')
  await p.tap('#loadPause')
  await p.tap('#pause')
  await p.tap('#album summary')
  assert.equal(await p.textContent('#sketchCount'), '1 / 3')
  await p.reload()
  await p.uncheck('#sound')
  await p.tap('#loadNight')
  await p.tap('#findSketch')
  await p.waitForSelector('#album[open]')
  assert.equal(await p.locator('#sketchPages svg').count(), 3)
  assert.match(await p.innerText('#sketchEnding'), /Lina/)
  if (process.env.ALBUM_FRAME) await p.locator('#sketchPages').screenshot({ path: process.env.ALBUM_FRAME })
  await p.tap('#sketchResume')
  await p.waitForSelector('#pause:visible')
  assert.ok(await p.isHidden('#findSketch'))
  await p.tap('#pause')
  await p.tap('#chapters summary')
  await p.tap('#replay')
  await p.waitForSelector('#findSketch:visible')
  await p.tap('#pause')
  await p.tap('#album summary')
  assert.equal(await p.textContent('#sketchCount'), '2 / 3')
  assert.ok(await p.isHidden('#sketchEnding'))
  assert.deepEqual(errors, [])
  console.log('All three illustrations, closing note and resume OK')
} finally {
  await browser.close()
}
