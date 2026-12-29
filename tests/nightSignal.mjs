import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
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
  const game = new Night(30)
  game.player = { x: 0, z: -16 }
  game.jacket = game.mustered = true
  game.advanceTo(40)
  const view = { yaw: 2.7, pitch: -0.22, lantern: false }
  await page.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(game, view),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#loadNight')
  await page.tap('#skip')
  await page.tap('#signal')
  await page.waitForSelector('#compass', { state: 'hidden' })
  // The burst must reach the middle of the scene despite the initial aft view.
  await page.waitForFunction(
    () => {
      const frame = document.createElement('canvas')
      const ctx = frame.getContext('2d')
      ctx.drawImage(document.querySelector('#ocean'), 0, 0, 300, 150)
      const pixels = ctx.getImageData(100, 50, 100, 50).data
      let white = 0
      for (let i = 0; i < pixels.length; i += 4)
        if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 200) white++
      return white > 10
    },
    undefined,
    { timeout: 6200 },
  )
  await page.waitForSelector('#compass:visible', { timeout: 9000 })
  assert.ok(await page.isHidden('#signal'))
  await page.keyboard.press('Escape')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.equal(saved.yaw, view.yaw)
  assert.equal(saved.pitch, view.pitch)
  await page.tap('#resume')
  await page.tap('#skip')
  await page.keyboard.press('f')
  await page.waitForSelector('#compass', { state: 'hidden' })
  await page.tap('#skip')
  await page.waitForSelector('#signal:visible')
  await page.tap('#signal')
  await page.waitForSelector('#compass', { state: 'hidden' })
  await page.tap('#ocean', { position: { x: 165, y: 410 } })
  await page.waitForSelector('#compass:visible')
  // Start at the port boat with reduced motion and check a pause mid-flight.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 844, height: 390 })
  await page.tap('#pause')
  game.player.x = -8
  game.act()
  assert.equal(game.aboard, 0)
  await page.evaluate(
    (save) => localStorage.setItem('titanic.1912.night.pause.v1', JSON.stringify(save)),
    nightSave(game, view),
  )
  await page.reload()
  await page.uncheck('#sound')
  await page.tap('#loadPause')
  await page.tap('#skip')
  await page.waitForSelector('#signal:visible')
  await page.tap('#pause')
  const flight = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.equal(flight.aboard, 0)
  assert.ok(Number.isFinite(flight.signalAge))
  await page.reload()
  await page.uncheck('#sound')
  await page.tap('#loadPause')
  await page.tap('#signal')
  await page.waitForSelector('#compass', { state: 'hidden' })
  // The paused photographer should see the tracked flare, not the stored aft heading.
  await page.waitForTimeout(2100)
  await page.tap('#pause')
  await page.tap('#photoOpen')
  const pending = page.waitForEvent('download')
  await page.tap('#photoSave')
  const file = await pending
  const png = await readFile(await file.path())
  const white = await page.evaluate(async (base64) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + base64
    await image.decode()
    const frame = document.createElement('canvas')
    const ctx = frame.getContext('2d')
    ctx.drawImage(image, 0, 0, 300, 150)
    const pixels = ctx.getImageData(100, 50, 100, 50).data
    let count = 0
    for (let i = 0; i < pixels.length; i += 4)
      if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 180) count++
    return count
  }, png.toString('base64'))
  assert.ok(white > 3, 'flare visible in exported photo')
  await page.tap('#photoBack')
  await page.tap('#resume')
  await page.tap('#signal')
  await page.waitForSelector('#compass', { state: 'hidden' })
  await page.keyboard.press('f')
  await page.waitForSelector('#compass:visible')
  await page.tap('#skip')
  await page.waitForSelector('#summary:visible')
  assert.match(await page.textContent('#summary'), /Im Rettungsboot/)
  assert.match(await page.innerText('#memories'), /Notrakete beobachtet[\s\S]*Im Rettungsboot/)
  assert.deepEqual(errors, [])
  console.log('Signal visible, original view preserved, repeated jumps and touch cancellation OK')
} finally {
  await browser.close()
}
