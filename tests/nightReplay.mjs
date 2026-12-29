import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 740 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#late')
  await p.tap('#use')
  await p.tap('#pause')
  await p.tap('#saveNight')
  const manual = () => p.evaluate(() => localStorage.getItem('titanic.1912.night.v1'))
  const saved = await manual()
  assert.ok(saved)
  await p.tap('#resume')
  for (let i = 0; i < 4; i++) await p.tap('#skip')
  await p.waitForSelector('#chapters[open]')
  assert.match(await p.innerText('#summary'), /unter Wasser/)
  assert.match(await p.innerText('#chapterPreview'), /Weste angelegt[\s\S]*Abfahrt 02:05/)
  await p.selectOption('#chapter', '5')
  assert.match(await p.innerText('#chapterPreview'), /Alle Boote abgelegt/)
  await p.tap('#suggestChapter')
  assert.match(await p.innerText('#chapterAdvice'), /Steuerbord.*Reserve/)
  assert.ok(Number(await p.inputValue('#chapter')) < 5)
  assert.equal(await manual(), saved)
  await p.selectOption('#chapter', '1')
  assert.ok(await p.isHidden('#chapterAdvice'))
  assert.match(await p.innerText('#chapterPreview'), /ohne Weste[\s\S]*Weste anlegen/)
  await p.tap('#replay')
  await p.waitForSelector('#use:visible')
  assert.equal(await p.textContent('#use'), 'Weste anlegen')
  assert.equal(await p.textContent('#clock'), '01:50')
  await p.tap('#pause')
  assert.equal(await p.locator('#chapter option').count(), 2)
  assert.equal(await manual(), saved)
  assert.deepEqual(errors, [])
  console.log('Replayed a flooded journey on touch and preserved the manual save')
} finally {
  await browser.close()
}
