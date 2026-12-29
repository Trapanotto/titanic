import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  page.setDefaultTimeout(6500)
  const photos = []
  page.on('request', (r) => {
    if (r.url().includes('/rundgang/')) photos.push(r.url())
  })
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#next')
  await page.tap('#zoom')
  const frame = await page.locator('#view').boundingBox()
  const img = await page.locator('#scene').boundingBox()
  assert.ok(img.width > frame.width * 2.4)
  const client = await page.context().newCDPSession(page)
  const drag = (type, n) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: n === undefined ? [] : [{ x: frame.x + frame.width * n, y: frame.y + frame.height * n }],
    })
  await drag('touchStart', 0.94)
  await drag('touchMove', 0.65)
  await drag('touchMove', 0.06)
  await drag('touchEnd')
  await page.waitForFunction(
    () => document.querySelector('#scene').getBoundingClientRect().right < innerWidth,
  )
  assert.equal(await page.innerText('#score'), '0 / 5 Spuren')
  const p = await page.locator('#scene').boundingBox()
  await page.touchscreen.tap(p.x + p.width * 0.9, p.y + p.height * 0.81)
  assert.equal(await page.innerText('#score'), '1 / 5 Spuren')
  assert.equal(photos.length, 2)
  await page.tap('#next')
  assert.equal(await page.getAttribute('#zoom', 'aria-pressed'), 'false')
  await page.tap('#zoom')
  const box = await page.locator('#view').boundingBox()
  const pinch = (type, span) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: span
        ? [-1, 1].map((sign, i) => ({
            id: i + 1,
            x: box.x + box.width / 2 + sign * span,
            y: box.y + box.height / 2,
          }))
        : [],
    })
  await pinch('touchStart', 35)
  await pinch('touchMove', 60)
  await pinch('touchMove', 90)
  await pinch('touchEnd')
  await page.waitForSelector('#view[data-factor="4,0×"]')
  assert.equal(await page.innerText('#score'), '1 / 5 Spuren')
  await page.focus('#view')
  await page.keyboard.press('-')
  assert.equal(await page.getAttribute('#view', 'data-factor'), '3,5×')
  await page.keyboard.press('+')
  assert.equal(await page.getAttribute('#view', 'data-factor'), '4,0×')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await page.tap('#zoom')
  await pinch('touchStart', 100)
  await pinch('touchMove', 45)
  await pinch('touchMove', 25)
  await pinch('touchEnd')
  await page.waitForSelector('#view[data-factor="1,3×"]')
  await page.tap('#zoom')
  assert.equal(await page.getAttribute('#zoom', 'aria-pressed'), 'false')
  console.log('Touch drag, two-finger zoom limits, zoomed target, image budget, navigation and keyboard OK')
} finally {
  await browser.close()
}
