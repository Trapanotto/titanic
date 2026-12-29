import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  const rescue = !!process.env.RESCUE
  if (!rescue) await page.check('#escort')
  if (process.env.FOLLOW) await page.check('#followView')
  await page.selectOption('#pace', rescue ? '10' : '30')
  const combined = rescue || !!process.env.COMBINED
  if (rescue) {
    await page.tap('#shortScenes summary')
    await page.tap('#rescueStart')
    await page.waitForSelector('#clock:text("bis Abfahrt")')
    if (process.env.RESCUE_FRAME) await page.screenshot({ path: process.env.RESCUE_FRAME })
  } else {
    if (combined) await page.check('#letterMission')
    await page.tap(combined ? '#start' : '#late')
  }
  for (const action of [
    'Weste anlegen',
    ...(combined ? ['Brief mitnehmen'] : []),
    'Glocke läuten',
    'Nora begleiten',
    'Nora zum Bruder bringen',
    ...(combined ? ['Brief übergeben'] : []),
    'Ins Boot steigen',
  ]) {
    if (action !== 'Weste anlegen') await page.tap('#assist')
    await page.waitForSelector('#use:text("' + action + '")')
    if (action === 'Nora zum Bruder bringen' && process.env.ESCORT_FRAME)
      await page.screenshot({ path: process.env.ESCORT_FRAME })
    await page.tap('#use')
    if (action === 'Brief mitnehmen') {
      await page.tap('#foldLetter')
      await page.waitForSelector('#pause:visible')
    }
    if (action === 'Nora begleiten') {
      await page.waitForSelector('#event:text("roten Schal")')
      await page.tap('#assist')
      await page.waitForSelector('#zone:text("Aufgang")')
      await page.tap('#pause')
      assert.match(await page.innerText('#escortNote'), /folgt dir/)
      await page.tap('#escapePlan summary')
      assert.match(await page.innerText('#nightMap'), /Nora ·/)
      await page.reload()
      await page.uncheck('#sound')
      await page.tap('#loadPause')
      await page.waitForSelector('#pause:visible')
    }
  }
  await page.tap('#skip:text("Zum Ablegen")')
  await page.tap('#skip:text("Zum Epilog")')
  await page.waitForSelector('#escortNote:visible')
  assert.match(await page.innerText('#memories'), /Nora vor Kabine[\s\S]*Nora am Sammelpunkt/)
  assert.match(await page.innerText('#escortNote'), /Schal ihres Bruders/)
  if (combined) assert.match(await page.innerText('#memories'), /Brief dem Steward/)
  if (rescue) {
    assert.match(await page.innerText('#rescueReport'), /7 \/ 7/)
    const stamps = await page.locator('#rescueReport time').allTextContents()
    assert.equal(stamps.length, 7)
    assert.deepEqual(stamps, [...stamps].sort())
    assert.ok(stamps.at(-1) < '02:05:00')
  }
  assert.deepEqual(errors, [])
  console.log('Escorted Nora, restored on stairs, reunited on deck and reached lifeboat')
} finally {
  await browser.close()
}
