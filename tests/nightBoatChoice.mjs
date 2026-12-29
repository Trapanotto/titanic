import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(8500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const game = new Night(160)
  game.player = { x: 0, z: -16 }
  game.jacket = game.bell = true
  game.advanceTo(55)
  await p.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(game, { yaw: 0, pitch: -0.2, lantern: false }),
  )
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#loadNight')
  await p.tap('#use:text("Gruppe anmelden")')
  await p.tap('#switchBoat')
  await p.waitForSelector('#objective:text("Steuerbord")')
  if (process.env.BOAT_CHOICE_FRAME) await p.screenshot({ path: process.env.BOAT_CHOICE_FRAME })
  await p.keyboard.press('v')
  await p.waitForSelector('#objective:text("Backbord")')
  await p.tap('#switchBoat')
  await p.tap('#assist')
  await p.tap('#use:text("Ins Boot steigen")')
  await p.waitForSelector('#objective:text("An Bord · Ablegen um 02:05")')
  assert.ok(await p.isHidden('#switchBoat'))
  await p.tap('#pause')
  await p.reload()
  await p.tap('#loadPause')
  await p.waitForSelector('#objective:text("An Bord · Ablegen um 02:05")')
  await p.tap('#skip')
  await p.waitForSelector('#clock:text("02:05")')
  assert.deepEqual(errors, [])
  console.log('Starboard selection, guided boarding, checkpoint and departure OK')
} finally {
  await browser.close()
}
