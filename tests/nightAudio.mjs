import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const game = new Night(30)
  game.player = { x: -8, z: -16 }
  game.mustered = game.jacket = game.rowing = true
  game.act()
  await page.addInitScript(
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
    nightSave(game, { yaw: 0, pitch: 0, lantern: false }),
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.deepEqual(await page.evaluate(() => Object.keys(window.clips)), [])
  await page.tap('#nightMix summary')
  await page.check('#captions')
  await page.focus('#actionLevel')
  await page.keyboard.press('Home')
  await page.reload()
  assert.equal(await page.inputValue('#actionLevel'), '0')
  assert.ok(await page.isChecked('#captions'))
  await page.tap('#loadNight')
  await page.waitForFunction(() => clips.wind?.currentTime > 0 && clips.wind.volume > 0.1)
  assert.equal(await page.evaluate(() => clips.ocean3.volume), 0)
  await page.tap('#skip:text("Zum Ablegen")')
  await page.waitForFunction(() => clips.creak?.currentTime > 0)
  await page.waitForSelector('#event:text("Seile knarren")')
  await page.tap('#skip:text("Zum Rudern")')
  await page.waitForFunction(() => clips.splash?.currentTime > 0 && clips.ocean3.volume > 0.04)
  await page.tap('#pause')
  assert.ok(await page.evaluate(() => Object.values(clips).every((a) => a.paused)))
  await page.uncheck('#sound')
  await page.tap('#resume')
  await page.tap('#use')
  assert.ok(await page.evaluate(() => Object.values(clips).every((a) => a.paused)))
  await page.waitForSelector('#event:text("Ruder tauchen ein")')
  await page.reload()
  assert.ok(!(await page.isChecked('#sound')))
  await page.tap('#loadNight')
  await page.tap('#skip:text("Zum Ablegen")')
  await page.waitForSelector('#event:text("Seile knarren")')
  assert.deepEqual(await page.evaluate(() => Object.keys(window.clips)), [])
  await page.reload()
  await page.setViewportSize({ width: 320, height: 640 })
  await page.tap('#late')
  for (let i = 0; i < 3; i++) await page.tap('#skip')
  await page.waitForSelector('#event:text("Stromausfall"):text("Wasser schwappt")')
  const notice = await page.locator('#event').boundingBox()
  const guide = await page.locator('#compass').boundingBox()
  assert.ok(notice.y + notice.height <= guide.y)
  await page.tap('#pause')
  await page.check('#sound')
  await page.tap('#nightMix summary')
  await page.focus('#ambientLevel')
  await page.keyboard.press('Home')
  await page.focus('#actionLevel')
  await page.keyboard.press('End')
  await page.reload()
  assert.equal(await page.inputValue('#ambientLevel'), '0')
  assert.equal(await page.inputValue('#actionLevel'), '100')
  await page.tap('#start')
  await page.waitForFunction(() => clips.impact?.currentTime > 0)
  assert.deepEqual(await page.evaluate(() => Object.keys(window.clips)), ['impact'])
  console.log('Night audio loads on demand, follows lowering and release, pauses and stays muted')
} finally {
  await browser.close()
}
