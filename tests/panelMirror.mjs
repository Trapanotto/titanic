import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:5188/').href)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  const results = await page.evaluate(async () => (await import('/tests/panelMirror.js')).samplePanels())
  assert.deepEqual(errors, [])
  for (const { deck, pixels } of results) {
    const gilded = deck === 2 || deck === 3
    const a = gilded ? 255 : 0,
      b = gilded ? 64 : 0
    const bay = [91, 111, 121, a, 198, 209, 222, b, 58, 209, 222, b, 165, 111, 121, a]
    assert.deepEqual(pixels, [...bay, ...bay])
  }
} finally {
  await browser.close()
}
