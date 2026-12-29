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
  await page.tap('#clockOpen')
  const hands = page.locator('#clockFaces output')
  // Check actual SVG geometry, not just the numeric labels. An incorrect
  // transform origin can move the hands entirely outside the dial in WebKit.
  async function checkHands() {
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('#clockFaces svg')).every((svg) => {
        const face = svg.getBoundingClientRect()
        const hand = svg.querySelector('.hand path').getBoundingClientRect()
        const pivot = svg.querySelector('.hand circle').getBoundingClientRect()
        const x = face.left + face.width / 2,
          y = face.top + face.height / 2
        if (Math.hypot(pivot.left + pivot.width / 2 - x, pivot.top + pivot.height / 2 - y) > 1) return false
        const hour = Number(svg.parentElement.querySelector('output').textContent)
        const angle = (hour * Math.PI) / 6
        const dx = hand.left + hand.width / 2 - x,
          dy = hand.top + hand.height / 2 - y
        return (
          dx * Math.sin(angle) - dy * Math.cos(angle) > face.width * 0.09 &&
          Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)) < 1
        )
      }),
    )
  }
  await checkHands()
  assert.deepEqual(await hands.allTextContents(), ['9', '6', '9'])
  await page.keyboard.press('a')
  await page.reload()
  await page.tap('#clockOpen')
  assert.deepEqual(await hands.allTextContents(), ['12', '9', '9'])
  await checkHands()
  await page.tap('#windUndo')
  await checkHands()
  assert.deepEqual(await hands.allTextContents(), ['9', '6', '9'])
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [393, 852],
    [852, 393],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await page
        .locator('#clockwork')
        .evaluate((d) => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight),
      String(width),
    )
  }
  for (const moves of [2, 4, 6]) {
    for (let i = 0; i < moves; i++) {
      await page.tap('#windHint')
      await page.tap('#windKeys .suggest')
    }
    assert.deepEqual(await hands.allTextContents(), ['12', '12', '12'])
    await checkHands()
    assert.match(await page.innerText('#windStatus'), /Alle Zeiger/)
    await page.tap('#windNext')
  }
  assert.match(await page.innerText('#windTitle'), /1 \/ 3/)
  await page.tap('#windClose')
  assert.deepEqual(errors, [])
  console.log('Clockwork touch, keyboard, undo, hints, layouts, reload and replay OK')
} finally {
  await browser.close()
}
