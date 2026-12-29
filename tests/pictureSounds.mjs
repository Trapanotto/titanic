import assert from 'node:assert/strict'
import { webkit } from 'playwright-core'
const browser = await webkit.launch()
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 852 },
  })
  const files = []
  const errors = []
  page.on('request', (r) => files.push(r.url()))
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  assert.ok(!files.some((url) => url.includes('/audio/')))
  await page.tap('#quiz')
  const matches = {
    Holz: 'Freitreppe',
    Porzellan: 'Speisesaal',
    Papier: 'Funkraum',
    Glocke: 'Brücke',
    Welle: 'Reling',
  }
  const seen = new Set()
  for (let i = 0; i < 5; i++) {
    await page.tap('#caption')
    const text = await page.innerText('#soundStatus')
    const word = Object.keys(matches).find((key) => text.includes(key))
    assert.ok(word, text)
    seen.add(word)
    await page.tap('#answers button:text("' + matches[word] + '")')
    assert.match(await page.innerText('#soundStatus'), /^Richtig/)
    await page.tap('#advance')
  }
  assert.equal(seen.size, 5)
  assert.match(await page.innerText('#soundStatus'), /5 von 5/)
  await page.tap('#advance')
  await page.tap('form button:first-child')
  await page.waitForSelector('dialog', { state: 'hidden' })
  assert.equal(await page.innerText('#score'), '0 / 5 Spuren')
  assert.ok(files.some((url) => url.includes('/audio/')))
  assert.deepEqual(errors, [])
  console.log('Five mobile sound rounds, captions, scoring, replay and close OK')
} finally {
  await browser.close()
}
