import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 720, height: 420 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world?.state.id === 'promenade' && !qa.world.fitting)
  await page.keyboard.press('p')
  await page.waitForFunction(() => !!qa.world.state.photo)
  const samples = await page.evaluate(async () => {
    const frames = () => qa.world.renderer.info.render.frame
    const counts = []
    for (let i = 0; i < 40; i++) {
      const before = frames()
      await new Promise(requestAnimationFrame)
      counts.push(frames() - before)
    }
    return counts
  })
  console.log('WebGL renders per animation frame', samples.join(','))
  assert.ok(samples.slice(20).filter((n) => n === 0).length >= 14)
  const frame = () => page.evaluate(() => qa.world.renderer.info.render.frame)
  const before = await frame()
  await page.locator('[data-id=exposure]').evaluate((el) => {
    el.value = '1'
    el.dispatchEvent(new Event('input'))
  })
  await page.waitForFunction(
    (n) => qa.world.renderer.info.render.frame > n && qa.world.state.photo.exposure === 1,
    before,
    { timeout: 2000 },
  )
  await page.setViewportSize({ width: 650, height: 400 })
  await page.evaluate(async () => {
    for (let i = 0; i < 22; i++) await new Promise(requestAnimationFrame)
  })
  const download = page.waitForEvent('download')
  await page.tap('[data-photo=save]')
  const saved = await download
  assert.match(saved.suggestedFilename(), /\.png$/)
  const png = await readFile(await saved.path())
  assert.ok(png.length > 10000, 'shutter saved an empty canvas')
  assert.equal(png.readUInt32BE(16) / png.readUInt32BE(20), 650 / 400)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !qa.world.state.photo)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
