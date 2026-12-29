import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const errors = []
  for (const late of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 810, height: 480 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    const n = new Night(160, late)
    const side = late ? 1 : -1
    n.player = { x: side * 8, z: -16 }
    n.mustered = n.jacket = n.rowing = true
    n.act()
    n.advanceTo(late ? 153 : 73)
    await page.addInitScript(
      (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
      nightSave(n, { yaw: side * 1.35, pitch: -0.3, lantern: false }),
    )
    await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
    await page.uncheck('#sound')
    await page.selectOption('#graphics', late ? 'eco' : 'sharp')
    await page.click('#loadNight')
    await page.waitForSelector('#pause:visible')
    // Sample the exposed strip of water between the gunwale and the hull.
    const sample = await page.waitForFunction(
      () => {
        const frame = document.createElement('canvas')
        frame.width = 810
        frame.height = 480
        const ctx = frame.getContext('2d')
        ctx.drawImage(document.querySelector('#ocean'), 0, 0, 810, 480)
        const pixels = ctx.getImageData(230, 227, 350, 43).data
        let gold = 0,
          water = 0
        for (let i = 0; i < pixels.length; i += 4) {
          const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]]
          if (r > 120 && r > g + 18 && g > b + 12) gold++
          if (b > r + 15) water++
        }
        return pixels[3] && { gold, water }
      },
      undefined,
      { timeout: 5000 },
    )
    const count = await sample.jsonValue()
    console.log(late ? 'After blackout' : 'Before blackout', count)
    assert.ok(count.water > 1500)
    if (late) assert.ok(count.gold < 20)
    else assert.ok(count.gold > 80)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
