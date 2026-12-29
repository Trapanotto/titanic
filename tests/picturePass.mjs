import { readFile } from 'node:fs/promises'
import { webkit, chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  await p.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.match(await p.innerText('#passLabel'), /0\/5/)
  for (const [index, id] of ['clockwork', 'dining', 'radio', 'helm', 'davits'].entries()) {
    await p.tap('#passOpen')
    await p.locator('#passList button').nth(index).tap()
    assert.ok(await p.isVisible('#' + id))
    if (id === 'radio') {
      await p.tap('#quiet')
      for (const word of ['EIS', 'MGY', 'CQD']) {
        for (const letter of word) await p.keyboard.press(letter)
        if (word !== 'CQD') await p.tap('#nextSignal')
      }
    }
    await p.keyboard.press('Escape')
  }
  await p.reload()
  assert.match(await p.innerText('#passLabel'), /1\/5/)
  assert.match(await p.innerText('#score'), /^0/)
  await p.tap('#passOpen')
  assert.equal(await p.locator('#passList .earned').count(), 1)
  assert.match(await p.innerText('#passList .earned'), /Funkdienst/)
  assert.ok(await p.isHidden('#passSave'))
  await p.evaluate(() =>
    localStorage.setItem(
      'titanic.picturePass.v1',
      JSON.stringify(['boat', 'helm', 'radio', 'clock', 'dining']),
    ),
  )
  await p.reload()
  await p.tap('#passOpen')
  assert.equal(await p.locator('#passList .earned').count(), 5)
  const pending = p.waitForEvent('download')
  await p.tap('#passSave')
  const download = await pending
  assert.equal(download.suggestedFilename(), 'Titanic-Bordpass.png')
  const bytes = await readFile(await download.path())
  assert.equal(bytes.readUInt32BE(16), 1200)
  assert.equal(bytes.readUInt32BE(20), 760)
  assert.ok(bytes.length > 15000)
  if (process.env.PREVIEW) await download.saveAs(process.env.PREVIEW)
  console.log('Pass navigation, stamp persistence and independent picture progress OK')
} finally {
  await browser.close()
}
