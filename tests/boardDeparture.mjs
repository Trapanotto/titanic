import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        channel: process.env.BROWSER || 'msedge',
        args: ['--ignore-gpu-blocklist'],
      })
try {
  const p = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true })
  p.setDefaultTimeout(18000)
  const errors = [],
    files = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => files.push(r.url()))
  await p.goto(new URL('rettung.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.equal(await p.isVisible('#toNight'), false)
  for (let i = 0; i < 4; i++) await p.tap('#rush')
  const time = (await p.innerText('#clock')).slice(0, 5)
  await p.tap('#toNight')
  await p.waitForSelector('#fromBoard:visible')
  assert.ok((await p.innerText('#fromBoard')).includes(time))
  assert.ok(!files.some((url) => url.includes('/nightScene-')))
  assert.match(await p.innerText('#boardHeading'), /Gang/)
  await p.route('**/nightScene-*.js', (route) => route.abort(), { times: 1 })
  await p.uncheck('#sound')
  await p.tap('#fromBoard')
  await p.waitForSelector('#boardInfo:text("3D konnte nicht starten")')
  await p.tap('#backToBoard')
  await p.waitForSelector('#map svg')
  assert.equal((await p.innerText('#clock')).slice(0, 5), time)
  assert.match(await p.innerText('#act'), /Nora zum Bruder/)
  await p.tap('#toNight')
  await p.waitForSelector('#fromBoard:visible')
  await p.uncheck('#sound')
  await p.selectOption('#pace', '30')
  await p.tap('#fromBoard')
  await p.waitForSelector('#clock:text("4/7")')
  await p.tap('#pause')
  assert.equal(await p.locator('#rescueReport time').count(), 4)
  assert.equal(await p.inputValue('#pace'), '30')
  assert.equal(await p.evaluate(() => localStorage.getItem('titanic.1912.night.v1')), null)
  assert.deepEqual(errors, [])
  console.log('Map to 3D with Nora and letter, selected pace and independent save OK')
} finally {
  await browser.close()
}
