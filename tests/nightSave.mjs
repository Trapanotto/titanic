import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(await p.isHidden('#loadNight'))
  await p.selectOption('#pace', '160')
  await p.uncheck('#sound')
  await p.tap('#late')
  await p.tap('#use')
  await p.tap('#lantern')
  await p.tap('#pause')
  await p.tap('#saveNight')
  assert.match(await p.textContent('#saveStatus'), /gespeichert/)
  await p.reload()
  assert.match(await p.textContent('#loadNight'), /01:50/)
  assert.ok(await p.isHidden('#loadPause'))
  await p.uncheck('#sound')
  await p.tap('#loadNight')
  await p.waitForSelector('#pause:visible')
  assert.equal(await p.getAttribute('#lantern', 'aria-pressed'), 'true')
  assert.equal(await p.inputValue('#pace'), '160')
  assert.equal(await p.textContent('#clock'), '01:50')
  assert.ok(await p.isHidden('#use'))
  await p.tap('#pause')
  assert.match(await p.textContent('#summary'), /✓ Schwimmweste/)
  await p.tap('#resume')
  await p.tap('#skip')
  await p.waitForFunction(() => document.querySelector('#clock').textContent === '02:00')
  await p.tap('#lantern')
  await p.tap('#pause')
  assert.match(await p.textContent('#saveStatus'), /automatisch gesichert/)
  await p.reload()
  assert.match(await p.textContent('#loadPause'), /02:00/)
  assert.match(await p.textContent('#loadNight'), /01:50/)
  await p.uncheck('#sound')
  await p.tap('#loadPause')
  await p.waitForSelector('#pause:visible')
  assert.equal(await p.textContent('#clock'), '02:00')
  assert.equal(await p.getAttribute('#lantern', 'aria-pressed'), 'false')
  await p.tap('#skip')
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota', 'QuotaExceededError')
    }
  })
  await p.tap('#pause')
  assert.match(await p.textContent('#saveStatus'), /nicht möglich/)
  await p.tap('#saveNight')
  assert.match(await p.textContent('#saveStatus'), /nicht möglich/)
  await p.tap('#resume')
  await p.waitForSelector('#pause:visible')
  assert.deepEqual(errors, [])
  console.log('Touch save and restore OK')
} finally {
  await browser.close()
}
