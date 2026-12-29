import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#start')
  await page.waitForSelector('#pause:visible')
  await page.keyboard.press('p')
  await page.waitForSelector('#photoBar:visible')
  const clock = await page.textContent('#clock')
  assert.ok(await page.isHidden('#instruments'))
  const snapshot = async () => {
    const download = page.waitForEvent('download')
    await page.tap('#photoSave')
    const file = await download
    assert.match(file.suggestedFilename(), /^Titanic-\d{4}\.png$/)
    const bytes = await readFile(await file.path())
    assert.ok(bytes.length > 15000)
    return bytes
  }
  const first = await snapshot()
  assert.equal(first.readUInt32BE(16), 360)
  await page.tap('#photoLines')
  assert.ok(await page.isVisible('#photoGrid'))
  assert.ok(first.equals(await snapshot()))
  await page.tap('#photoFold')
  assert.ok(await page.isHidden('#photoBar'))
  const session = await page.context().newCDPSession(page)
  const gesture = (type, xs) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, id) => ({ x, y: 290, id })) })
  await gesture('touchStart', [135, 225])
  await gesture('touchMove', [90, 270])
  await gesture('touchEnd', [])
  await page.waitForFunction(() => document.querySelector('#photoZoom').valueAsNumber === 2)
  await page.waitForSelector('#photoReset:text("2×")')
  if (process.env.GRID_FRAME) await page.screenshot({ path: process.env.GRID_FRAME })
  await page.tap('#photoReset')
  assert.equal(await page.inputValue('#photoZoom'), '1')
  await page.keyboard.press('h')
  await page.keyboard.press('g')
  assert.ok(await page.isHidden('#photoGrid'))
  assert.ok(first.equals(await snapshot()))
  await page.check('#photoCard')
  await page.tap('#photoLines')
  const grid = await page.locator('#photoGrid').boundingBox()
  assert.ok(Math.abs(grid.y - 62) < 1 && Math.abs(grid.x - 9) < 1)
  const card = await snapshot()
  assert.ok(!first.equals(card))
  const corner = await page.evaluate(() =>
    Array.from(document.querySelector('#postcard').getContext('2d').getImageData(0, 0, 1, 1).data),
  )
  assert.deepEqual(corner, [244, 229, 198, 255])
  assert.ok(await page.locator('#photoZoom').evaluate((input) => input.clientWidth >= 100))
  await page.uncheck('#photoCard')
  assert.ok(await page.isHidden('#postcard'))
  await page.keyboard.press('ArrowLeft')
  await page.focus('#photoZoom')
  await page.keyboard.press('End')
  assert.equal(await page.inputValue('#photoZoom'), '3')
  assert.ok(!first.equals(await snapshot()))
  await page.check('#photoCard')
  await page.setViewportSize({ width: 740, height: 360 })
  assert.equal((await snapshot()).readUInt32BE(16), 740)
  const rotated = await page.locator('#photoGrid').boundingBox()
  assert.ok(Math.abs(rotated.width - 722) < 1 && Math.abs(rotated.height - 289) < 1)
  await page.keyboard.press('0')
  assert.equal(await page.inputValue('#photoZoom'), '1')
  assert.equal(await page.textContent('#clock'), clock)
  await page.keyboard.press('Escape')
  assert.ok(await page.isHidden('#postcard'))
  await page.tap('#pause')
  await page.tap('#photoOpen')
  await page.tap('#photoBack')
  assert.ok(await page.isVisible('#resume'))
  assert.deepEqual(errors, [])
  console.log('Photo zoom, PNG download, rotation and both return paths OK')
} finally {
  await browser.close()
}
