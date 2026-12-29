import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await page.isHidden('#boatOpen'))
  await page.tap('#stops button:nth-child(5)')
  await page.tap('#boatOpen')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => document.querySelector('#bowLine').getAttribute('y2') === '60')
  assert.equal(await page.getAttribute('#sternLine', 'y2'), '40')
  await page.tap('#bow')
  assert.match(await page.innerText('#fallStatus'), /kippen/)
  await page.reload()
  await page.tap('#boatOpen')
  assert.equal(await page.getAttribute('#bowLine', 'y2'), '60')
  await page.tap('#fallUndo')
  assert.ok(await page.isDisabled('#fallUndo'))
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [393, 852],
    [852, 393],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await page
        .locator('#davits')
        .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
      String(width),
    )
  }
  for (const moves of [12, 10, 10]) {
    for (let i = 0; i < moves; i++) {
      await page.tap('#fallTip')
      await page.tap('#falls .suggest')
    }
    assert.match(await page.innerText('#fallStatus'), /schwimmt/)
    await page.waitForFunction(
      () => document.querySelector('#hull').getAttribute('transform') === 'translate(0 160) rotate(0 160 0)',
    )
    await page.tap('#fallNext')
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
  assert.match(await page.innerText('#fallTitle'), /1 \/ 3/)
  await page.locator('#bow').focus()
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowRight')
  }
  assert.match(await page.innerText('#fallStatus'), /schwimmt/)
  await page.tap('#fallClose')
  await page.evaluate(() =>
    sessionStorage.setItem('titanic.davits.v1', JSON.stringify({ level: 1, path: ['bow'] })),
  )
  await page.reload()
  await page.tap('#boatOpen')
  assert.match(await page.innerText('#fallTitle'), /1 \/ 3/)
  assert.ok(await page.isDisabled('#fallUndo'))
  assert.deepEqual(errors, [])
  console.log('Boat lowering, animation, unsafe pull, reload, undo and three exercises OK')
} finally {
  await browser.close()
}
