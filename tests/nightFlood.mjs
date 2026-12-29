import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const errors = []
  for (const minute of [140, 146]) {
    const page = await browser.newPage({ viewport: { width: 680, height: 440 } })
    page.setDefaultTimeout(7000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    const game = new Night(160)
    game.player = { x: 0, z: 2 }
    game.jacket = game.bell = true
    game.advanceTo(minute)
    assert.ok(game.water > 0.35 && !game.ended)
    await page.addInitScript(
      (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
      nightSave(game, { yaw: 0, pitch: -0.98, lantern: false }),
    )
    await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
    await page.uncheck('#sound')
    await page.selectOption('#graphics', 'eco')
    await page.click('#loadNight')
    await page.waitForSelector('#pause:visible')
    const sample = await page.waitForFunction(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 680
      canvas.height = 440
      const ctx = canvas.getContext('2d')
      ctx.drawImage(document.querySelector('#ocean'), 0, 0, 680, 440)
      const data = ctx.getImageData(210, 80, 260, 295).data
      let gold = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] > 100 && data[i] > data[i + 2] + 35) gold++
      return data[3] && { gold }
    })
    const { gold } = await sample.jsonValue()
    console.log('Flooded passage', minute, gold)
    if (minute === 140) assert.ok(gold > 100)
    else assert.ok(gold < 10)
    if (minute === 140) {
      // Look down at the near edge of the water. Bright blue-grey crests
      // must appear as we walk and subside when the player stops.
      const checkCrests = (moving) => {
        const c = document.createElement('canvas')
        c.width = 680
        c.height = 440
        const ctx = c.getContext('2d')
        ctx.drawImage(document.querySelector('#ocean'), 0, 0, 680, 440)
        const pixels = ctx.getImageData(180, 260, 320, 180).data
        let crests = 0
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i + 2] > 69 && pixels[i + 1] > 60 && pixels[i + 2] >= pixels[i]) crests++
        return pixels[3] && (moving ? crests > 160 : crests < 10)
      }
      await page.waitForFunction(checkCrests, false)
      await page.keyboard.down('w')
      await page.waitForFunction(checkCrests, true)
      await page.keyboard.up('w')
      await page.waitForFunction(checkCrests, false)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
