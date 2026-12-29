import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await page.isHidden('#checkpoints'))
  await page.uncheck('#sound')
  await page.selectOption('#pace', '160')
  await page.tap('#start')
  await page.tap('#lantern')
  await page.tap('#use')
  await page.reload()
  await page.tap('#checkpoints summary')
  assert.equal(await page.innerText('#checkpointCount'), '1 / 5')
  await page.tap('[data-checkpoint="jacket"]')
  await page.waitForSelector('#pause:visible')
  assert.equal(await page.getAttribute('#lantern', 'aria-pressed'), 'true')
  assert.match(await page.innerText('#objective'), /Kabinentür/)
  assert.ok(await page.isHidden('#use'))
  for (const action of ['Glocke läuten', 'Gruppe anmelden', 'Ins Boot steigen']) {
    await page.tap('#assist')
    await page.waitForSelector('#use:visible')
    assert.equal(await page.innerText('#use'), action)
    await page.tap('#use')
  }
  await page.tap('#pause')
  await page.tap('#saveNight')
  const manual = await page.evaluate(() => localStorage.getItem('titanic.1912.night.v1'))
  assert.ok(manual)
  await page.tap('#checkpoints summary')
  assert.equal(await page.innerText('#checkpointCount'), '4 / 5')
  await page.tap('[data-checkpoint="muster"]')
  await page.tap('#switchBoat')
  await page.tap('#assist')
  await page.waitForSelector('#use:visible')
  await page.tap('#use')
  await page.tap('#pause')
  await page.reload()
  await page.tap('#checkpoints summary')
  assert.equal(await page.innerText('#checkpointCount'), '5 / 5')
  assert.equal(await page.evaluate(() => localStorage.getItem('titanic.1912.night.v1')), manual)
  for (const [id, expected] of [
    ['port', /00:45/],
    ['starboard', /02:05/],
    ['bell', /Aufgang/],
  ]) {
    await page.tap('[data-checkpoint="' + id + '"]')
    await page.waitForSelector('#pause:visible')
    assert.match(await page.innerText('#objective'), expected)
    await page.tap('#pause')
    await page.tap('#checkpoints summary')
    assert.equal(await page.locator('#checkpointList button').count(), 5)
  }
  await page.evaluate(() => {
    localStorage.removeItem('titanic.1912.night.checkpoint.jacket.v1')
    localStorage.setItem('titanic.1912.night.checkpoint.bell.v1', '{')
  })
  await page.reload()
  assert.equal(await page.locator('#checkpointList button').count(), 3)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota', 'QuotaExceededError')
    }
  })
  await page.tap('#late')
  await page.tap('#use')
  await page.tap('#pause')
  await page.tap('#checkpoints summary')
  assert.match(await page.innerText('[data-checkpoint="jacket"]'), /Nur bis zum Neuladen/)
  await page.tap('[data-checkpoint="jacket"]')
  await page.waitForSelector('#pause:visible')
  assert.match(await page.innerText('#objective'), /Kabinentür/)
  await page.reload()
  assert.equal(await page.locator('[data-checkpoint="jacket"]').count(), 0)
  assert.deepEqual(errors, [])
  console.log('All five night checkpoints, boat choice and manual save isolation OK')
} finally {
  await browser.close()
}
