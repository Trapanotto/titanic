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
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await page.isHidden('#radioOpen'))
  await page.tap('#stops button:nth-child(3)')
  await page.tap('#radioOpen')
  const key = (letter) =>
    page
      .locator('#radioKeys button')
      .filter({ hasText: new RegExp('^' + letter) })
      .tap()
  await page.tap('#ear')
  assert.match(await page.innerText('#tape'), /[?]/)
  assert.ok(!(await page.getAttribute('#tape', 'aria-label')).includes('kurz'))
  await page.tap('#quiet')
  assert.ok(await page.isHidden('#repeatSignal'))
  assert.match(await page.innerText('#tape'), /•/)
  await page.tap('#ear')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await page
        .locator('#radio')
        .evaluate((r) => r.scrollWidth <= r.clientWidth && r.scrollHeight <= r.clientHeight),
      String(width),
    )
  }
  await key('M')
  assert.match(await page.innerText('#radioStatus'), /passt nicht/)
  await page.tap('#repeatSignal')
  for (const word of ['EIS', 'MGY', 'CQD']) {
    for (const letter of word) await key(letter)
    assert.equal(await page.innerText('#tape'), word)
    if (word === 'CQD') assert.match(await page.innerText('#radioStatus'), /8 von 9/)
    if (word === 'EIS') await page.setViewportSize({ width: 852, height: 393 })
    await page.tap('#nextSignal')
  }
  assert.match(await page.innerText('#radioTitle'), /1 \/ 3/)
  await page.tap('#radio form button:first-child')
  await page.tap('#next')
  assert.ok(await page.isHidden('#radioOpen'))
  await page.addInitScript(() => {
    window.AudioContext = undefined
  })
  await page.reload()
  await page.tap('#stops button:nth-child(3)')
  await page.tap('#radioOpen')
  assert.match(await page.innerText('#radioStatus'), /Ton nicht verfügbar/)
  await page.keyboard.press('e')
  assert.match(await page.innerText('#tape'), /E__.*••/)
  assert.deepEqual(errors, [])
  console.log('Funkdienst OK')
} finally {
  await browser.close()
}
