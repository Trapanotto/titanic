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
  page.setDefaultTimeout(5000)
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#stops button:nth-child(2)')
  await page.tap('#diningOpen')
  const place = page.locator('#places button')
  const initial = await place.allTextContents()
  await page.tap('#checkTable')
  assert.equal(await page.locator('#clues .miss').count(), 1)
  await place.nth(0).tap()
  await place.nth(1).tap()
  await page.tap('#tableUndo')
  assert.deepEqual(await place.allTextContents(), initial)
  const solution = ['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo']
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
  await page.tap('#diningClose')
  console.log('Dining clues, swap, undo, solve and replay OK')
} finally {
  await browser.close()
}
