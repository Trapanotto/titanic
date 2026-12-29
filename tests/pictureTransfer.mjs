import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
import { travelCode, readTravelCode } from '../src/pictureTransfer.ts'
for (let n = 0; n < 1024; n++) {
  const values = n.toString(4).padStart(5, '0').split('').map(Number)
  const code = travelCode(values)
  assert.deepEqual(readTravelCode(code), values)
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 10; j++) {
      if (j !== Number(code[i])) assert.equal(readTravelCode(code.slice(0, i) + j + code.slice(i + 1)), null)
    }
  }
}
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await webkit.launch()
try {
  const opts = { isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } }
  const source = await browser.newPage(opts)
  await source.goto('http://127.0.0.1:4188/bilder.html')
  await source.tap('#hint')
  await source.tap('#hint')
  await source.tap('#passOpen')
  await source.tap('#transferOpen')
  const code = await source.innerText('#travelCode')
  assert.equal(code, travelCode([1, 0, 0, 0, 0]))
  const p = await browser.newPage(opts)
  await p.context().setOffline(true)
  await p.goto(new URL('../dist/Titanic-Offline.html', import.meta.url).href)
  await p.tap('#passOpen')
  await p.tap('#transferOpen')
  await p.fill('#codeEntry', '100000')
  assert.ok(await p.isDisabled('#transferApply'))
  await p.fill('#codeEntry', code)
  await p.tap('#transferApply')
  assert.equal(await p.innerText('#travelCode'), code)
  await p.fill('#codeEntry', travelCode([2, 3, 0, 2, 0]))
  await p.tap('#transferApply')
  assert.equal(await p.innerText('#travelCode'), travelCode([3, 3, 0, 2, 0]))
  await p.fill('#codeEntry', code)
  assert.ok(await p.isDisabled('#transferApply'))
  await p.tap('#transferClose')
  assert.equal(await p.locator('#passList .earned').count(), 3)
  await p.reload()
  assert.match(await p.innerText('#score'), /^2 /)
  assert.match(await p.innerText('#passLabel'), /3\/5/)
  console.log('1024 codes, all one-digit errors and online to offline merge OK')
} finally {
  await browser.close()
}
