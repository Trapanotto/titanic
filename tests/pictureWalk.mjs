import assert from 'node:assert/strict'
import { webkit } from 'playwright-core'
const browser = await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  page.setDefaultTimeout(6000)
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
    if (i === 2) {
      await page.reload()
      assert.equal(await page.innerText('h1'), 'Funkraum')
      assert.match(await page.innerText('#score'), /^2/)
      await page.setViewportSize({ width: 852, height: 393 })
    }
    await page.locator('#scene').evaluate((img) => img.decode())
    if (i === 1) {
      await page.tap('#hint')
      await page.tap('#zoom')
      for (const [width, height] of [
        [393, 852],
        [852, 393],
      ]) {
        await page.setViewportSize({ width, height })
        const frame = await page.locator('#view').boundingBox()
        const ring = await page.locator('#ring').boundingBox()
        assert.ok(ring.x >= frame.x && ring.y >= frame.y)
        assert.ok(ring.x + ring.width <= frame.x + frame.width)
        assert.ok(ring.y + ring.height <= frame.y + frame.height)
      }
    }
    const r = await page.locator('#scene').boundingBox()
    await page.touchscreen.tap(r.x + (r.width * x) / 100, r.y + (r.height * y) / 100)
    assert.match(await page.innerText('#score'), new RegExp('^' + (i + 1)))
    await page.tap('#next')
  }
  assert.match(await page.innerText('#score'), /^0/)
  assert.ok(!files.some((url) => /assets\/(main|voyage|rockets)-/.test(url)))
  await page.tap('header a')
  await page.waitForSelector('#home.preparing')
  await page.evaluate(() => sessionStorage.setItem('titanic.1912.startingWalk', String(Date.now())))
  await page.reload()
  await page.route('**/rundgang/stairs.jpg', (route) => route.abort(), { times: 1 })
  await page.tap('#pictureWalk')
  await page.waitForSelector('#loadState:text("Bild fehlt")')
  await page.tap('#view')
  await page.waitForSelector('#loadState[hidden]', { state: 'attached' })
  assert.match(await page.innerText('#score'), /^0/)
  await page.tap('#hint')
  await page.waitForSelector('#ring:visible')
  await page.tap('#hint')
  assert.match(await page.innerText('#score'), /^1/)
  console.log('Mobile picture walk, five clues, resume, recovery link and image retry OK')
} finally {
  await browser.close()
}
