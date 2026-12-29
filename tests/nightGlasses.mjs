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
    (save) => {
      if (!localStorage.getItem('titanic.1912.night.v1'))
        localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save))
    },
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
  await page.tap('#morseStart')
  await page.tap('#longMark')
  await page.waitForSelector('#morseHint:text("Noch einmal")')
  await page.tap('#cancelMark')
  await page.keyboard.press('k')
  await page.tap('#telegraph')
  await page.keyboard.press('Space')
  await page.tap('#shortMark')
  await page.waitForSelector('#morseHint:text("4 / 9")')
  await page.keyboard.down('Space')
  await page.waitForSelector('#keyText:text("Lang")')
  if (process.env.MORSE_FRAME) await page.screenshot({ path: process.env.MORSE_FRAME })
  await page.keyboard.up('Space')
  await page.waitForSelector('#morseHint:text("5 / 9")')
  for (const key of '22111') await page.keyboard.press(key)
  await page.waitForSelector('#sighting:text("SOS gesendet")', { timeout: 15000 })
  await page.tap('#lower')
  await page.waitForSelector('#stick:visible')
  await page.keyboard.press('b')
  assert.equal(await page.innerText('#magnify'), '3×')
  await page.keyboard.press('z')
  assert.equal(await page.innerText('#magnify'), '6×')
  await page.tap('#pause')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.equal(saved.journal.at(-1).key, 'sos')
  assert.equal(saved.yaw, view.yaw)
  assert.equal(saved.pitch, view.pitch)
  assert.equal(saved.journal.filter((entry) => entry.key === 'steamer').length, 1)
  await page.tap('#resume')
  await page.waitForSelector('#pause:visible')
  assert.ok(await page.isHidden('#lens'))
  await page.reload()
  await page.tap('#loadPause')
  await page.tap('#pause')
  assert.match(await page.textContent('#memories'), /Dampfers/)
  assert.match(await page.textContent('#memories'), /Handlampe SOS/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 640, height: 360 })
  for (const aboard of [false, true]) {
    const n = new Night(160)
    n.player = aboard ? { x: -8, z: -16 } : { x: 1, z: -19.5 }
    n.mustered = n.jacket = true
    if (aboard) {
      n.rowing = true
      n.act()
      n.advanceTo(73)
      assert.equal(n.aboard, 0)
    }
    await page.evaluate(
      (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
      nightSave(n, view),
    )
    await page.reload()
    await page.uncheck('#sound')
    await page.tap('#loadNight')
    await page.tap('#glasses')
    await page.keyboard.press('g')
    await page.waitForFunction(() =>
      /Dampfer|versperrt/.test(document.querySelector('#sighting').textContent),
    )
    const msg = await page.innerText('#sighting')
    console.log(aboard ? 'Lifeboat' : 'Behind deckhouse', msg)
    assert.match(msg, aboard ? /Dampfer/ : /versperrt/)
    if (aboard) {
      await page.tap('#morseStart')
      for (const key of '111222111') await page.keyboard.press(key)
      await page.waitForSelector('#morseHint:text("Sende SOS")')
      assert.equal(await page.locator('#morse.lit').count(), 0)
      await page.tap('#cancelMark')
      await page.waitForSelector('#morseStart:visible')
    } else assert.ok(await page.isHidden('#morseStart'))
    await page.keyboard.press('Escape')
    assert.ok(await page.isHidden('#lens'))
    await page.tap('#pause')
    assert.equal((await page.textContent('#memories')).includes('Dampfers'), aboard)
    assert.doesNotMatch(await page.textContent('#memories'), /Handlampe SOS/)
  }
  assert.deepEqual(errors, [])
  console.log('Binoculars touch, keys, zoom and pause OK')
} finally {
  await browser.close()
}
