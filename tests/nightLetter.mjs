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
      await page.waitForSelector('.sketch:visible')
      await page.selectOption('#closing', 'song')
      assert.match(await page.textContent('#postscript'), /Klavier/)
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
  await page.tap('#resume')
  await page.tap('#skip')
  await page.waitForSelector('#skip:text("Zum Epilog")')
  await page.tap('#skip')
  await page.waitForSelector('#letterEnding:visible')
  assert.match(await page.innerText('#letterEnding'), /Emilies Kornblumen/)
  const journal = page.locator('#memories')
  assert.match(await journal.innerText(), /Brief eingesteckt[\s\S]*Steward anvertraut[\s\S]*Im Rettungsboot/)
  assert.ok(await journal.evaluate((node) => node.scrollWidth <= node.clientWidth))
  // Return to the steward after finishing the journey and choose the other ending.
  await page.tap('#chapters summary')
  const delivery = await page
    .locator('#chapter option')
    .filter({ hasText: 'Brief übergeben' })
    .getAttribute('value')
  await page.selectOption('#chapter', delivery)
  await page.tap('#replay')
  await page.waitForSelector('#use:text("Brief übergeben")')
  await page.tap('#pause')
  await page.tap('#letterSheet summary')
  assert.equal(await page.inputValue('#closing'), 'garden')
  await page.selectOption('#closing', 'song')
  await page.tap('#foldLetter')
  await page.tap('#use:text("Brief übergeben")')
  await page.tap('#assist')
  await page.tap('#use:text("Ins Boot steigen")')
  await page.tap('#skip:text("Zum Ablegen")')
  await page.tap('#skip:text("Zum Epilog")')
  await page.waitForSelector('#letterEnding:visible')
  assert.match(await page.innerText('#letterEnding'), /Klavier/)
  assert.equal((await journal.innerText()).match(/Steward anvertraut/g).length, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
