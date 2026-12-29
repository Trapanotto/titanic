import { webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await webkit.launch()
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 393, height: 852 },
  })
  page.setDefaultTimeout(6000)
  const files = []
  page.on('request', (r) => files.push(r.url()))
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('a[href="./rettung.html"]')
  await page.waitForSelector('#map svg')
  assert.equal(await page.innerText('#clock'), '01:50')
  for (let i = 0; i < 7; i++) await page.tap(i < 4 ? '#rush' : '#act')
  assert.match(await page.innerText('#story'), /Boot.*Nora.*Brief/)
  await page.tap('#act')
  for (let i = 0; i < 6; i++) await page.tap('#act')
  assert.match(await page.innerText('#story'), /abgelegt/)
  await page.tap('#act')
  await page.tap('#act')
  await page.tap('#skip')
  await page.tap('#act')
  await page.tap('#skip')
  await page.tap('#act')
  await page.tap('#act')
  assert.equal(await page.innerText('#story'), 'Du bist im Boot.')
  assert.ok(!files.some((path) => /assets\/(nightScene|rockets|voyage|main)-/.test(path)))
  console.log('WebKit map game, full rescue, failure and short route without 3D OK')
} finally {
  await browser.close()
}
