import { unzipSync } from 'three/addons/libs/fflate.module.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('p')
  await p.tap('#photoKeep')
  await p.waitForSelector('#photoStatus:text("Im Fotoalbum gespeichert")')
  await p.check('#photoCard')
  await p.tap('#photoKeep')
  await p.waitForSelector('#photoStatus:text("Im Fotoalbum gespeichert")')
  await p.reload()
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#albumStatus:text("1 / 2")')
  assert.match(await p.innerText('#albumStatus'), /Postkarte/)
  if (process.env.ALBUM_FRAME) await p.locator('#photoAlbum').screenshot({ path: process.env.ALBUM_FRAME })
  await p.tap('#albumImage')
  await p.waitForSelector('#albumLarge[open]')
  const touch = await p.context().newCDPSession(p)
  for (const [type, x] of [
    ['touchStart', 285],
    ['touchMove', 155],
    ['touchMove', 45],
    ['touchEnd', 0],
  ])
    await touch.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 300 }] : [] })
  await p.waitForSelector('#albumStatus:text("2 / 2")')
  await p.keyboard.press('ArrowLeft')
  await p.waitForSelector('#albumStatus:text("1 / 2")')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#albumLarge', { state: 'hidden' })
  await p.tap('#pickPhoto')
  await p.waitForSelector('#sheetDownload:visible')
  await p.tap('#albumNext')
  await p.waitForSelector('#albumStatus:text("2 / 2")')
  await p.waitForFunction(() => document.querySelector('#albumImage').naturalWidth === 360)
  await p.tap('#pickPhoto')
  await p.waitForSelector('#sheetDownload:visible')
  assert.equal(await p.innerText('#pickCount'), '2 / 3')
  const saving = p.waitForEvent('download')
  await p.tap('#sheetDownload')
  const souvenir = await saving
  assert.equal(souvenir.suggestedFilename(), 'Titanic-Erinnerungsblatt.png')
  const sheet = await readFile(await souvenir.path())
  assert.equal(sheet.readUInt32BE(16), 1800)
  assert.equal(sheet.readUInt32BE(20), 1200)
  await p.locator('#compactSheet').evaluate((box) => {
    box.click()
    box.click()
    box.click()
  })
  await p.waitForFunction(() => document.querySelector('#sheetPreview').naturalWidth === 900)
  const small = p.waitForEvent('download')
  await p.tap('#sheetDownload')
  const compact = await readFile(await (await small).path())
  assert.equal(compact.readUInt32BE(16), 900)
  assert.equal(compact.readUInt32BE(20), 600)
  if (process.env.SHEET_FRAME) await p.locator('#souvenir').screenshot({ path: process.env.SHEET_FRAME })
  await p.tap('#pickPhoto')
  assert.equal(await p.innerText('#pickCount'), '1 / 3')
  const downloading = p.waitForEvent('download')
  await p.tap('#albumDownload')
  const bytes = await readFile(await (await downloading).path())
  assert.ok(bytes.length > 15000)
  assert.equal(bytes.readUInt32BE(16), 360)
  await p.locator('#albumZip').evaluate((button) => {
    button.click()
    button.click()
  })
  await p.waitForSelector('#archiveStatus:text("ZIP abgebrochen")')
  const exporting = p.waitForEvent('download')
  await p.tap('#albumZip')
  const file = await exporting
  assert.equal(file.suggestedFilename(), 'Titanic-Fotoalbum.zip')
  const archive = unzipSync(await readFile(await file.path()))
  assert.equal(Object.keys(archive).filter((name) => name.endsWith('.png')).length, 2)
  assert.ok(bytes.equals(archive['Titanic-Album-1.png']))
  assert.match(new TextDecoder().decode(archive['Bildverzeichnis.txt']), /Titanic-Album-2.png.*Postkarte/)
  const folder = await mkdtemp(join(tmpdir(), 'titanic-album-'))
  const gallery = await browser.newPage({ viewport: { width: 390, height: 780 } })
  try {
    for (const name of ['Fotoalbum.html', 'Titanic-Album-1.png', 'Titanic-Album-2.png'])
      await writeFile(join(folder, name), archive[name])
    await gallery.context().setOffline(true)
    await gallery.goto(pathToFileURL(join(folder, 'Fotoalbum.html')).href)
    assert.equal(await gallery.locator('figure').count(), 2)
    await gallery.waitForFunction(() => [...document.images].every((img) => img.naturalWidth === 360), null, {
      timeout: 6000,
    })
    if (process.env.GALLERY_FRAME) await gallery.screenshot({ path: process.env.GALLERY_FRAME })
    assert.ok(await gallery.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await gallery.setViewportSize({ width: 1080, height: 800 })
    await gallery.emulateMedia({ media: 'print' })
    assert.equal(
      await gallery
        .locator('figure')
        .first()
        .evaluate((el) => getComputedStyle(el).breakInside),
      'avoid',
    )
    await gallery.emulateMedia({ media: 'screen' })
    await gallery.keyboard.press('Tab')
    await gallery.keyboard.press('Enter')
    await gallery.waitForURL('**/Titanic-Album-2.png')
    assert.ok(gallery.url().endsWith('Titanic-Album-2.png'))
  } finally {
    await gallery.close()
    await rm(folder, { recursive: true, force: true })
  }
  p.once('dialog', (d) => d.dismiss())
  await p.tap('#albumDelete')
  assert.match(await p.innerText('#albumStatus'), /2 \/ 2/)
  p.once('dialog', (d) => d.accept())
  await p.tap('#albumDelete')
  await p.waitForSelector('#albumStatus:text("1 / 1")')
  assert.match(await p.innerText('#albumStatus'), /Postkarte/)
  await p.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get: () => {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }),
  )
  await p.reload()
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#albumStatus:text("nicht zugegriffen")')
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('p')
  await p.tap('#photoKeep')
  await p.waitForSelector('#photoStatus:text("Album nicht verfügbar")')
  assert.ok(await p.isEnabled('#photoKeep'))
  const fallback = p.waitForEvent('download')
  await p.tap('#photoSave')
  assert.match((await fallback).suggestedFilename(), /\.png$/)
  assert.deepEqual(errors, [])
  console.log('Local photo and postcard album, reload, PNG export and removal OK')
} finally {
  await browser.close()
}
