import { webkit, chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(4000)
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await page.isHidden('#helmOpen'))
  await page.tap('#stops button:nth-child(4)')
  await page.tap('#helmOpen')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [852, 393],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await page
        .locator('#helm')
        .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
      String(width),
    )
  }
  const turn = (n) => page.tap('[data-turn="' + n + '"]')
  const confirm = () => page.tap('#helmConfirm')
  await confirm()
  assert.match(await page.innerText('#helmFeedback'), /45° nach Steuerbord/)
  await turn(45)
  await confirm()
  await page.keyboard.press('Shift+ArrowLeft')
  await turn(-5)
  await turn(-5)
  assert.equal(await page.innerText('#heading'), '350°')
  await confirm()
  await page.reload()
  await page.tap('#helmOpen')
  assert.equal(await page.innerText('#heading'), '350°')
  assert.match(await page.innerText('#helmTitle'), /3 \/ 4/)
  assert.equal(await page.getAttribute('#previousHeading', 'transform'), 'rotate(350)')
  await page.setViewportSize({ width: 852, height: 393 })
  assert.ok(await page.isHidden('#bearing'))
  await turn(45)
  for (let i = 0; i < 3; i++) await turn(-5)
  await confirm()
  await turn(-45)
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
  await confirm()
  assert.match(await page.innerText('#helmFeedback'), /3 von 4/)
  await confirm()
  assert.equal(await page.innerText('#heading'), '000°')
  const rose = await page.locator('#rose').boundingBox()
  const x = rose.x + rose.width / 2,
    y = rose.y + rose.height / 2,
    r = rose.width * 0.4
  await page.touchscreen.tap(x + r, y)
  assert.equal(await page.innerText('#heading'), '090°')
  await page.touchscreen.tap(x, y)
  assert.equal(await page.innerText('#heading'), '090°')
  await page.mouse.move(x - r, y)
  await page.mouse.down()
  assert.equal(await page.innerText('#heading'), '270°')
  await page.mouse.move(x, y - r, { steps: 7 })
  assert.equal(await page.innerText('#heading'), '000°')
  await page.mouse.move(x + r * 0.7, y - r * 0.7, { steps: 5 })
  await page.mouse.up()
  assert.equal(await page.innerText('#heading'), '045°')
  await confirm()
  await page.tap('#helmClose')
  await page.evaluate(() => sessionStorage.setItem('titanic.helm.v1', '{"round":999}'))
  await page.reload()
  await page.tap('#helmOpen')
  assert.match(await page.innerText('#helmTitle'), /1 \/ 4/)
  assert.deepEqual(errors, [])
  console.log('Four bridge orders with touch, keyboard, north crossing and retry OK')
} finally {
  await browser.close()
}
