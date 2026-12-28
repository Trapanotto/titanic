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
  await page.check('#letterMission')
  await page.selectOption('#pace', '30')
  await page.tap('#late')
  for (const action of [
    'Weste anlegen',
    'Brief mitnehmen',
    'Glocke läuten',
    'Gruppe anmelden',
    'Brief übergeben',
    'Ins Boot steigen',
  ]) {
    if (action !== 'Weste anlegen') await page.tap('#assist')
    await page.waitForFunction((a) => {
      const b = document.querySelector('#use')
      return !b.hidden && b.textContent === a
    }, action)
    await page.tap('#use')
    if (action === 'Brief mitnehmen') {
      await page.waitForSelector('#letterSheet[open]')
      await page.selectOption('#closing', 'garden')
      assert.match(await page.textContent('#postscript'), /Kornblumen/)
      await page.tap('#foldLetter')
      await page.waitForSelector('#pause:visible')
      await page.tap('#pause')
      await page.tap('#saveNight')
      await page.reload()
      await page.uncheck('#sound')
      await page.tap('#loadNight')
    }
    console.log(action)
  }
  await page.tap('#pause')
  assert.match(await page.textContent('#summary'), /Steward hat den Brief/)
  await page.tap('#letterSheet summary')
  assert.match(await page.innerText('#postscript'), /Kornblumen/)
  assert.ok(await page.isHidden('#letterChoices'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
