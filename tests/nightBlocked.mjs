import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { nightSave } from '../src/nightSave.ts'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const game = new Night(160)
  game.player = { x: -4.9, z: 4.65 }
  game.jacket = game.bell = true
  game.advanceTo(143)
  const save = nightSave(game, { yaw: 0, pitch: 0, lantern: true })
  await page.addInitScript(
    (data) => localStorage.setItem('titanic.1912.night.v1', JSON.stringify(data)),
    save,
  )
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.tap('#loadNight')
  await page.tap('#assist')
  await page.waitForSelector('#routeBlocked:visible', { timeout: 38000 })
  const blocked = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(blocked.z < -1.5 && blocked.x < 0)
  if (process.env.BLOCKED_FRAME) await page.screenshot({ path: process.env.BLOCKED_FRAME })
  assert.match(await page.innerText('#routeReason'), /tiefes Wasser/)
  assert.equal(await page.getAttribute('#assist', 'aria-pressed'), 'false')
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.v1'))), save)
  await page.tap('#routeMap')
  assert.ok(await page.locator('#escapePlan').evaluate((el) => el.open))
  await page.tap('#routeChapters')
  assert.ok(await page.locator('#chapters').evaluate((el) => el.open))
  await page.tap('#suggestChapter')
  assert.match(await page.innerText('#chapterAdvice'), /keinem gespeicherten Abschnitt/)
  await page.tap('#routeManual')
  await page.waitForSelector('#pause:visible')
  await page.tap('#pause')
  assert.ok(await page.isHidden('#routeBlocked'))
  assert.deepEqual(errors, [])
  console.log(
    'Flooded stair automatically pauses, keeps manual save and offers map, chapters and manual control',
  )
} finally {
  await browser.close()
}
