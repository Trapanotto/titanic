import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  page.setDefaultTimeout(6500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const game = new Night(160)
  game.player = { x: -8, z: -16 }
  game.jacket = game.mustered = true
  game.letter = 'delivered'
  game.act()
  game.advanceTo(68)
  await page.addInitScript(
    (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
    nightSave(game, { yaw: 0, pitch: 0, lantern: false }),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#loadNight')
  await page.tap('#skip')
  await page.tap('#claraDrawing summary')
  const paper = page.locator('#claraDrawing canvas')
  const snapshot = () => paper.evaluate((c) => c.toDataURL())
  const first = await snapshot()
  await page.tap('#claraPens button[aria-label="Ziegelrot"]')
  await paper.tap({ position: { x: 95, y: 40 } })
  assert.ok(first !== (await snapshot()))
  await page.tap('#claraUndo')
  assert.ok(first === (await snapshot()))
  await page.tap('#claraRedo')
  assert.ok(first !== (await snapshot()))
  await page.tap('#claraUndo')
  const box = await paper.boundingBox()
  await page.mouse.move(box.x + 45, box.y + 60)
  await page.mouse.down()
  for (const [x, y] of [
    [90, 75],
    [110, 50],
    [130, 65],
  ])
    await page.mouse.move(box.x + x, box.y + y, { steps: 10 })
  await page.mouse.up()
  assert.ok(await page.isDisabled('#claraRedo'))
  await page.tap('#claraUndo')
  for (const [name, color] of [
    ['Sonne', 'Ocker'],
    ['Möwe', 'Graphit'],
    ['Segelboot', 'Ziegelrot'],
  ]) {
    await page.tap('#claraPens button[aria-label="' + color + '"]')
    await page.selectOption('#claraTools select', name)
    if (name === 'Möwe') await paper.tap({ position: { x: 72, y: 44 } })
    else await page.tap('#claraPlace')
  }
  const finished = await snapshot()
  await page.tap('#claraUndo')
  assert.ok(finished !== (await snapshot()))
  await page.tap('#claraRedo')
  assert.ok(finished === (await snapshot()))
  await page.tap('#claraKeep')
  await page.waitForSelector('#claraDrawing [role=status]:text("gespeichert")')
  if (process.env.CLARA_FRAME)
    await page.locator('#claraDrawing').screenshot({ path: process.env.CLARA_FRAME })
  await page.tap('#photoAlbum summary')
  await page.waitForSelector('#albumStatus:text("Unser Meer")')
  await page.reload()
  await page.tap('#photoAlbum summary')
  await page.waitForSelector('#albumStatus:text("Unser Meer")')
  const download = page.waitForEvent('download')
  await page.tap('#albumDownload')
  const png = await readFile(await (await download).path())
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(png.readUInt32BE(16), 1080)
  assert.equal(png.readUInt32BE(20), 648)
  assert.deepEqual(errors, [])
  console.log('Clara drawing, touch, undo, redo, album reload and PNG export OK')
} finally {
  await browser.close()
}
