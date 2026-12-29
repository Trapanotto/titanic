import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 393, height: 852 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  async function checkLayout() {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [852, 393],
      [393, 852],
    ]) {
      await page.setViewportSize({ width, height })
      assert.ok(
        await page
          .locator('#dining')
          .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
        String(width),
      )
    }
  }
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#stops button:nth-child(2)')
  await page.tap('#diningOpen')
  const place = page.locator('#places button')
  const initial = await place.allTextContents()
  await page.tap('#checkTable')
  assert.equal(await page.locator('#clues .miss').count(), 1)
  await place.nth(0).tap()
  assert.equal(await page.locator('#clues .miss').count(), 1)
  await checkLayout()
  await place.nth(1).tap()
  assert.equal(await page.locator('#clues .miss').count(), 0)
  await page.reload()
  await page.tap('#diningOpen')
  await page.tap('#tableUndo')
  assert.deepEqual(await place.allTextContents(), initial)
  for (const solution of [
    ['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo'],
    ['Leo', 'Emil', 'Ada', 'Nora', 'Clara', 'Ben'],
  ]) {
    if (solution[0] === 'Leo') {
      await page.reload()
      await page.tap('#diningOpen')
      await checkLayout()
      assert.match(await page.innerText('#diningTitle'), /Dessert/)
      assert.equal(await page.locator('#clues li').count(), 4)
    }
    for (const [i, name] of solution.entries()) {
      const j = (await place.allTextContents()).indexOf(name)
      if (i === j) continue
      await place.nth(i).tap()
      await place.nth(j).tap()
    }
    await page.tap('#checkTable')
    assert.match(await page.innerText('#diningStatus'), /Alle sitzen richtig/)
    await page.tap('#checkTable')
    assert.ok(await page.isDisabled('#tableUndo'))
  }
  assert.match(await page.innerText('#diningTitle'), /Abendgesellschaft/)
  await page.tap('#diningClose')
  await page.evaluate(() => sessionStorage.setItem('titanic.table7.v1', '{"plan":["Ada","Ada"]}'))
  await page.reload()
  await page.tap('#diningOpen')
  assert.deepEqual((await place.allTextContents()).sort(), initial.sort())
  assert.deepEqual(errors, [])
  console.log('Dining clues, swap, undo, solve and replay OK')
} finally {
  await browser.close()
}
