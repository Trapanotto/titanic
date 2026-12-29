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
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
  const reduced = !!process.env.PORT_REDUCED
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  for (const side of [1, -1]) {
    const n = new Night(160)
    n.player = { x: side * 3.06, z: 13.25 }
    if (side === 1) await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
    await page.evaluate(
      (save) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(save)),
      nightSave(n, { yaw: (-side * Math.PI) / 2, pitch: 0.25, lantern: false }),
    )
    await page.reload()
    await page.uncheck('#sound')
    await page.click('#loadNight')
    await page.waitForSelector('#pause:visible')
    await page.keyboard.press('h')
    await page.waitForTimeout(550)
    if (side === 1 && process.env.PORT_FRAME) await page.screenshot({ path: process.env.PORT_FRAME })
    // This crop lies entirely below the horizon inside either window.
    const clip = { x: 345, y: 351, width: 106, height: 26 }
    const before = await page.screenshot({ clip })
    await page.waitForTimeout(480)
    const after = await page.screenshot({ clip })
    // The ship still tilts slowly with the simulation clock in both modes.
    const difference = await page.evaluate(
      async (frames) => {
        const pixels = await Promise.all(
          frames.map(async (frame) => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + frame
            await img.decode()
            const ctx = document.createElement('canvas').getContext('2d')
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, img.width, img.height).data
          }),
        )
        return pixels[0].reduce((sum, v, i) => sum + Math.abs(v - pixels[1][i]), 0) / pixels[0].length
      },
      [before.toString('base64'), after.toString('base64')],
    )
    console.log('Mean pixel change', difference)
    assert.ok(reduced ? difference < 1 : difference > 1)
    await page.keyboard.press('p')
    await page.waitForSelector('#photoBar:visible')
    if (side === -1 && process.env.PORT_PHOTO) await page.screenshot({ path: process.env.PORT_PHOTO })
    // Compare actual exports, since the photo controls overlap the water.
    const exportPhoto = async () => {
      const download = page.waitForEvent('download')
      await page.click('#photoSave')
      const bytes = await readFile(await (await download).path())
      assert.ok(bytes.length > 15000)
      return bytes
    }
    const still = await exportPhoto()
    await page.waitForTimeout(320)
    assert.ok(still.equals(await exportPhoto()))
    await page.click('#photoBack')
    await page.waitForSelector('#pause:visible')
  }
  assert.deepEqual(errors, [])
  console.log('Cabin window and sea OK', reduced ? '(reduced motion)' : '(animated)')
} finally {
  await browser.close()
}
