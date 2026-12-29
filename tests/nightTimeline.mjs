import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(7500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-deck')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('j')
  await p.waitForSelector('#voyageArt svg:visible')
  const latest = await p.innerText('#voyageCaption')
  assert.ok(await p.isDisabled('#voyageNext'))
  await p.tap('#voyagePrev')
  assert.notEqual(await p.innerText('#voyageCaption'), latest)
  await p.focus('#voyageTime')
  await p.keyboard.press('Home')
  assert.match(await p.innerText('#voyageCaption'), /23:40.*Bordzeit/s)
  assert.ok(await p.isDisabled('#voyagePrev'))
  if (process.env.TIMELINE_FRAME) await p.locator('#voyage').screenshot({ path: process.env.TIMELINE_FRAME })
  await p.keyboard.press('End')
  assert.equal(await p.innerText('#voyageCaption'), latest)
  assert.match(latest, /15. April/)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(
    await p.locator('#voyageArt [data-hull]').evaluate((n) => getComputedStyle(n).transitionDuration),
    '0s',
  )
  await p.keyboard.press('ArrowLeft')
  await p.tap('#voyagePlay')
  await p.waitForSelector('#voyagePlay[aria-pressed="false"]')
  assert.equal(await p.innerText('#voyageCaption'), latest)
  await p.tap('#voyagePlay')
  assert.match(await p.innerText('#voyageCaption'), /14. April/)
  assert.equal(await p.inputValue('#voyageTime'), '0')
  await p.waitForFunction(() => document.querySelector('#voyageTime').value === '1')
  await p.tap('#voyagePlay')
  assert.equal(await p.getAttribute('#voyagePlay', 'aria-pressed'), 'false')
  await p.tap('#voyagePlay')
  await p.tap('#voyagePrev')
  assert.equal(await p.getAttribute('#voyagePlay', 'aria-pressed'), 'false')
  await p.tap('#voyagePlay')
  await p.tap('#journal summary')
  await p.waitForSelector('#voyagePlay[aria-pressed="false"]', { state: 'attached' })
  await p.tap('#journal summary')
  await p.tap('#voyagePlay')
  await p.tap('#resume')
  assert.equal(await p.getAttribute('#voyagePlay', 'aria-pressed'), 'false')
  await p.waitForSelector('#pause:visible')
  assert.deepEqual(errors, [])
  console.log('Journal timeline navigation and return OK')
} finally {
  await browser.close()
}
