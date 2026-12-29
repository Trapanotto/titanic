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
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  const game = new Night(10)
  game.rowing = game.jacket = game.mustered = true
  game.player = { x: -8, z: -16 }
  game.act()
  assert.equal(game.aboard, 0)
  await page.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(game, { yaw: -Math.PI / 2, pitch: -0.23, lantern: false }),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#loadNight')
  await page.tap('#skip:text("Zum Ablegen")')
  await page.tap('#skip:text("Zum Rudern")')
  for (let i = 1; i <= 6; i++) {
    await page.waitForSelector('#use:enabled:text("Rudern")')
    if (i % 2) await page.tap('#use')
    else await page.keyboard.press('r')
    await page.waitForSelector('#use:disabled')
    assert.match(await page.innerText('#objective'), new RegExp(i + ' / 6'))
    if (i === 2) {
      await page.tap('#pause')
      await page.reload()
      await page.uncheck('#sound')
      await page.tap('#loadPause')
      await page.setViewportSize({ width: 844, height: 390 })
    }
    if (i === 4 && process.env.ROW_FRAME) await page.screenshot({ path: process.env.ROW_FRAME })
  }
  const score = (await page.innerText('#beatHint')).match(/Im Takt (\d)\/5/)[1]
  await page.waitForSelector('#summary:visible')
  assert.ok((await page.innerText('#rowingResult')).includes('Im Takt ' + score + ' / 5'))
  assert.match(await page.innerText('#memories'), /weggerudert/)
  assert.match(await page.innerText('#rowingResult'), /sechs gemeinsamen/)
  assert.ok(await page.isHidden('#retryRowing'))
  await page.tap('#again')
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.uncheck('#sound')
  await page.check('#rowing')
  await page.selectOption('#pace', '30')
  await page.tap('#late')
  for (const action of ['Weste anlegen', 'Glocke läuten', 'Gruppe anmelden', 'Ins Boot steigen']) {
    if (action !== 'Weste anlegen') await page.tap('#assist')
    await page.tap('#use:text("' + action + '")')
  }
  await page.tap('#skip:text("Zum Ablegen")')
  await page.tap('#skip:text("Zum Rudern")')
  await page.tap('#use:text("Rudern")')
  await page.waitForSelector('#distance:text("3 m gerudert")')
  await page.waitForSelector('#cadence.ready')
  assert.match(await page.innerText('#beatHint'), /Jetzt ziehen/)
  assert.equal(await page.locator('#cadence i').evaluate((bar) => bar.style.transform), 'scaleX(1)')
  await page.tap('#skip:text("Zum Epilog")')
  assert.match(await page.innerText('#rowingResult'), /1 \/ 6/)
  assert.doesNotMatch(await page.innerText('#memories'), /weggerudert/)
  await page.tap('#retryRowing')
  await page.waitForSelector('#use:enabled:text("Rudern")')
  assert.match(await page.innerText('#beatHint'), /Gib den Takt vor.*0\/5/)
  assert.match(await page.innerText('#objective'), /0 \/ 6/)
  await page.tap('#pause')
  assert.deepEqual(errors, [])
  console.log('Six strokes, touch and keyboard, pause and reload OK')
} finally {
  await browser.close()
}
