import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true })
  p.setDefaultTimeout(6500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await p.isHidden('#telegramDesk'))
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-boat')
  for (const label of ['Zum Ablegen', 'Zum Rudern', 'Zum Epilog']) await p.tap('#skip:text("' + label + '")')
  await p.tap('#telegramDesk summary')
  await p.tap('#wireLong')
  assert.match(await p.innerText('#wireHint'), /Noch einmal/)
  for (const [word, code] of [
    ['LEBE', '.-.. . -... .'],
    ['DANKE', '-.. .- -. -.- .'],
    ['GERETTET', '--. . .-. . - - . -'],
  ]) {
    await p.selectOption('#telegramDesk select', word)
    await p.focus('#wireShort')
    for (const mark of code.replaceAll(' ', '')) {
      if (word === 'LEBE') await p.tap(mark === '.' ? '#wireShort' : '#wireLong')
      else await p.keyboard.press(mark === '.' ? '1' : '2')
    }
    assert.match(await p.innerText('#wireHint'), /vollständig/)
    assert.ok(await p.isDisabled('#wireShort'))
    assert.ok(await p.isVisible('#wireCard'))
    if (word === 'GERETTET') {
      if (process.env.WIRE_FRAME) await p.locator('#wireCard').screenshot({ path: process.env.WIRE_FRAME })
      await p.tap('#wireKeep')
      await p.waitForSelector('#wireStatus:text("Im Fotoalbum gespeichert")')
      assert.ok(await p.isDisabled('#wireKeep'))
    }
    await p.tap('#wireReset')
    assert.ok(await p.isHidden('#wireCard'))
    assert.ok(await p.isEnabled('#wireShort'))
  }
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#albumStatus:text("Funktelegramm · GERETTET")')
  await p.waitForFunction(() => document.querySelector('#albumImage').naturalWidth === 1080)
  assert.deepEqual(errors, [])
  console.log('Telegram after rescue, retry, three messages, touch and keys OK')
} finally {
  await browser.close()
}
