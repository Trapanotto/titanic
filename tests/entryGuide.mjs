import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/atelier.webp', () => {})
  await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
  for (const [width, height] of [
    [320, 640],
    [568, 320],
    [1100, 720],
    [360, 740],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('#entryHelp').tap({ trial: true })
    const box = await page.locator('#entryHelp').boundingBox()
    assert.ok(
      box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height,
      'Einstieg outside viewport at ' + width + '×' + height,
    )
  }
  await page.tap('#entryHelp')
  for (const [id, name] of Object.entries({
    travel: 'Meine Reise',
    tour: 'Rundgang',
    missions: 'Missionen',
    movie: 'Film',
    night: 'Die letzte Nacht',
  })) {
    await page.tap('[data-interest=' + id + ']')
    assert.equal(await page.innerText('#entryPreview h3'), name)
    assert.equal(await page.locator('#entryOptions input:checked').count(), 1)
  }
  if (process.env.ENTRY_FRAME) await page.screenshot({ path: process.env.ENTRY_FRAME })
  await page.tap('[data-interest=travel]')
  await page.tap('#entryPreview button')
  await page.waitForSelector('.roles button:visible')
  assert.equal(await page.locator('.roles button').count(), 4)
  await page.tap('dialog .close')
  await page.setViewportSize({ width: 740, height: 360 })
  await page.tap('#entryHelp')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.innerText('#entryPreview h3'), 'Missionen')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#missions:visible')
  await page.tap('dialog .close')
  await page.tap('#entryHelp')
  await page.tap('[data-interest=night]')
  if (process.env.ENTRY_LANDSCAPE) await page.screenshot({ path: process.env.ENTRY_LANDSCAPE })
  await page.tap('#entryPreview a')
  await page.waitForSelector('#late:visible')
  assert.deepEqual(errors, [])
  console.log('Five menu choices, role selection and night link before 3D loading OK')
} finally {
  await browser.close()
}
