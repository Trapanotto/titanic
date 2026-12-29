import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
  if (process.env.DAWN_REDUCED) await p.emulateMedia({ reducedMotion: 'reduce' })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 220))
  })
  const n = new Night(160)
  n.player = { x: -8, z: -16 }
  n.mustered = n.jacket = true
  n.act()
  n.advanceTo(68)
  await p.addInitScript(
    (save) => {
      localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save))
      window.clips = {}
      const Native = window.Audio
      window.Audio = class extends Native {
        constructor(src) {
          super(src)
          window.clips[src.split('/').at(-1).split('.')[0]] = this
        }
      }
    },
    nightSave(n, { yaw: 0, pitch: 0, lantern: false }),
  )
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.check('#sound')
  await p.selectOption('#graphics', 'eco')
  const manual = await p.evaluate(() => localStorage.getItem('titanic.1912.night.v1'))
  await p.tap('#loadNight')
  await p.tap('#skip')
  await p.tap('#dawnOpen')
  await p.waitForSelector('#daybreak:visible')
  await p.waitForFunction(() => !clips.ocean1.paused && clips.ocean1.volume > 0.04 && clips.wind.volume > 0)
  assert.ok(await p.evaluate(() => clips.engine.paused))
  if (process.env.DAWN_FRAME) await p.screenshot({ path: process.env.DAWN_FRAME })
  await p.tap('#mirrorOpen')
  await p.waitForSelector('#mirrorRing:visible')
  await p.focus('#daybreak')
  await p.keyboard.press('Home')
  await p.tap('#mirrorAim')
  await p.waitForSelector('#mirrorHint:text("mindestens 25")')
  assert.equal(await p.innerText('#sunPercent'), '0 %')
  await p.focus('#daybreak')
  await p.keyboard.press('End')
  await p.tap('#mirrorAim')
  await p.waitForSelector('#mirrorHint:text("Ruhig halten")')
  await p.keyboard.down('ArrowRight')
  await p.waitForSelector('#mirrorHint:text("Schiffsbrücke")')
  await p.keyboard.up('ArrowRight')
  assert.equal(await p.locator('#mirrorRing').evaluate((e) => e.style.getPropertyValue('--arc')), '0deg')
  await p.keyboard.press('g')
  await p.waitForSelector('#mirrorHint:text("Ruhig halten")')
  await p.waitForSelector('#mirrorHint:text("Sie haben uns gesehen")')
  assert.ok(await p.isHidden('#mirrorRing'))
  assert.ok(await p.isHidden('#mirrorOpen'))
  if (process.env.MIRROR_FRAME) await p.screenshot({ path: process.env.MIRROR_FRAME })
  await p.focus('#daybreak')
  await p.keyboard.press('End')
  assert.equal(await p.inputValue('#daybreak'), '100')
  await p.tap('#dawnPlay')
  await p.waitForFunction(() => document.querySelector('#daybreak').valueAsNumber < 10)
  await p.setViewportSize({ width: 320, height: 640 })
  if (process.env.DAWN_PORTRAIT) await p.screenshot({ path: process.env.DAWN_PORTRAIT })
  const download = p.waitForEvent('download')
  await p.tap('#dawnCard')
  const image = await download
  assert.equal(image.suggestedFilename(), 'Titanic-Morgengrauen.png')
  const png = await readFile(await image.path())
  assert.equal(png.readUInt32BE(16), 320)
  assert.equal(png.readUInt32BE(20), 640)
  assert.ok(png.length > 15000)
  assert.equal(await p.getAttribute('#dawnPlay', 'aria-pressed'), 'false')
  await p.tap('#dawnKeep')
  await p.waitForSelector('#dawnStatus:text("Im Fotoalbum gespeichert")')
  await p.tap('#dawnBack')
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#albumStatus:text("Morgengrauen")')
  await p.tap('#photoAlbum summary')
  await p.waitForSelector('#summary:visible')
  assert.ok(await p.evaluate(() => Object.values(clips).every((a) => a.paused)))
  await p.tap('#dawnOpen')
  assert.ok(await p.isVisible('#mirrorOpen'))
  await p.tap('#mirrorOpen')
  await p.waitForSelector('#mirrorHint:not(:empty)')
  const ring = await p.locator('#mirrorRing').boundingBox()
  const top = await p.locator('#mirrorBar').boundingBox()
  const bottom = await p.locator('#dawnBar').boundingBox()
  assert.ok(top.y + top.height < ring.y && ring.y + ring.height < bottom.y)
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.keyboard.press('Escape')
  assert.ok(await p.isHidden('#mirrorRing'))
  assert.ok(await p.isHidden('#mirrorBar'))
  await p.waitForSelector('#summary:visible')
  assert.equal(await p.evaluate(() => localStorage.getItem('titanic.1912.night.v1')), manual)
  await p.tap('#chapters summary')
  await p.tap('#replay')
  await p.waitForSelector('#pause:visible')
  assert.ok(await p.isHidden('#dawnBar'))
  await p.tap('#pause')
  assert.ok(await p.isHidden('#dawnOpen'))
  assert.deepEqual(errors, [])
  console.log('Dawn epilogue, light slider and return OK')
} finally {
  await browser.close()
}
