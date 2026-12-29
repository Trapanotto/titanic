import assert from 'node:assert/strict'
import { webkit } from 'playwright-core'
const browser = await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  const files = []
  page.on('request', (r) => files.push(r.url()))
  await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
  await page.tap('#entryHelp')
  await page.tap('[data-interest=tour]')
  await page.tap('#entryPreview a')
  await page.waitForSelector('#scene')
  const points = [
    [50, 52],
    [90, 81],
    [60, 41],
    [50, 67],
    [82, 65],
  ]
  for (const [i, [x, y]] of points.entries()) {
    await page.locator('#scene').evaluate((img) => img.decode())
    const r = await page.locator('#scene').boundingBox()
    await page.touchscreen.tap(r.x + (r.width * x) / 100, r.y + (r.height * y) / 100)
    assert.match(await page.innerText('#score'), new RegExp('^' + (i + 1)))
    await page.tap('#next')
  }
  assert.match(await page.innerText('#score'), /^0/)
  assert.ok(!files.some((url) => /assets\/(main|voyage|rockets)-/.test(url)))
  console.log('Mobile picture walk, five clues and reset OK')
} finally {
  await browser.close()
}
