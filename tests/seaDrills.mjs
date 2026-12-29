import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('rettung.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#drillOpen')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [852, 393],
    [393, 852],
  ]) {
    await p.setViewportSize({ width, height })
    assert.ok(
      await p
        .locator('#drills')
        .evaluate((d) => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth),
    )
  }
  const buttons = p.locator('[data-drill]')
  for (const [i, limit] of [17, 13, 23].entries()) {
    await buttons.nth(i).tap()
    assert.ok((await p.innerText('#seaStats')).startsWith(limit + ' '))
    if (i === 1) await p.tap('#seaFog')
    await p.tap('#seaHint')
    await p.tap('#sea .hint')
    await p.tap('#seaClose')
    assert.match(await buttons.nth(i).innerText(), /Fortsetzen/)
  }
  await p.tap('#drillClose')
  assert.equal(await p.innerText('#clock'), '01:50:00')
  for (let i = 0; i < 7; i++) await p.tap(i < 4 ? '#rush' : '#act')
  await p.tap('#launchSearch')
  await p.tap('#seaFog')
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('ArrowUp')
  await p.tap('#seaClose')
  await p.reload()
  await p.tap('#drillOpen')
  await buttons.nth(1).tap()
  assert.match(await p.innerText('#seaStats'), /^12 /)
  assert.equal(await p.getAttribute('#seaFog', 'aria-pressed'), 'true')
  await p.tap('#seaFog')
  for (let i = 1; i < 11; i++) {
    await p.tap('#seaHint')
    await p.tap('#sea .hint')
  }
  assert.match(await p.innerText('#seaStory'), /Alle drei/)
  assert.match(await p.innerText('#seaStory'), /Gold mit 11/)
  await p.tap('#seaChart')
  assert.match(await buttons.nth(1).innerText(), /3 \/ 3 gerettet/)
  assert.match(await buttons.nth(1).innerText(), /★ Gold/)
  await buttons.nth(1).tap()
  await p.tap('#seaReset')
  await p.reload()
  await p.tap('#drillOpen')
  assert.match(await buttons.nth(1).innerText(), /Start.*13 Züge[\s\S]*★ Gold/)
  await p.tap('#drillClose')
  await p.tap('#launchSearch')
  assert.match(await p.innerText('#seaStats'), /^15 /)
  assert.equal(await p.getAttribute('#seaFog', 'aria-pressed'), 'true')
  assert.deepEqual(errors, [])
  console.log('Three independent drills, reload and campaign isolation OK')
} finally {
  await browser.close()
}
