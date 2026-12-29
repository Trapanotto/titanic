import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(6500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-deck')
  await p.tap('#glasses')
  await p.tap('#starMode')
  for (let i = 2; i <= 5; i++) {
    await p.waitForSelector('#sighting:text("' + i + ' / 5")')
    await p.tap('#horizon')
  }
  await p.waitForSelector('#sighting:text("Papierdrachen")')
  if (process.env.KITE_FRAME) await p.screenshot({ path: process.env.KITE_FRAME })
  await p.tap('#pause', { trial: true })
  await p.tap('#keepStars')
  await p.waitForSelector('#sighting:text("Im Fotoalbum gespeichert")')
  await p.tap('#lower')
  await p.tap('#glasses')
  await p.tap('#starMode')
  await p.waitForSelector('#keepStars:visible')
  for (const [title, count] of [
    ['Segelboot', 7],
    ['Wal', 9],
  ]) {
    if (count === 7) await p.tap('#nextSky')
    else await p.keyboard.press('y')
    for (let i = 2; i <= count; i++) {
      await p.waitForSelector('#sighting:text("' + i + ' / ' + count + '")')
      await p.keyboard.press('g')
    }
    await p.waitForSelector('#sighting:text("' + title + '")')
    if (process.env.SKY_FRAME) await p.screenshot({ path: process.env.SKY_FRAME + title + '.png' })
  }
  await p.tap('#nextSky')
  await p.waitForSelector('#sighting:text("Papierdrachen")')
  await p.keyboard.press('n')
  await p.waitForSelector('#morseStart:visible')
  await p.tap('#lower')
  await p.keyboard.press('j')
  await p.waitForSelector('#memories li:text("Papierdrachen")')
  await p.waitForSelector('#memories li:text("Segelboot")')
  await p.waitForSelector('#memories li:text("Wal")')
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#albumStatus:text("Papierdrachen")')
  await p.waitForFunction(() => document.querySelector('#albumImage').naturalWidth > 0)
  await p.setViewportSize({ width: 844, height: 390 })
  await p.reload()
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-boat')
  await p.waitForSelector('#glasses:visible')
  await p.keyboard.press('b')
  await p.keyboard.press('n')
  for (let i = 2; i <= 5; i++) {
    await p.waitForSelector('#sighting:text("' + i + ' / 5")')
    await p.keyboard.press('g')
  }
  await p.waitForSelector('#keepStars:visible')
  await p.tap('#keepStars', { trial: true })
  assert.deepEqual(errors, [])
  console.log('Kite on deck and lifeboat, album, return to ship and journal OK')
} finally {
  await browser.close()
}
