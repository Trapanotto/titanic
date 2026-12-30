import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:5188/').href)
  const results = await page.evaluate(async () => (await import('/tests/lensFrames.js')).cycleFrames())
  for (const { level, samples, passes, colors, depths, error } of results) {
    assert.equal(error, 0)
    assert.equal(samples, level === 'simple' ? 2 : level ? 0 : 4)
    assert.equal(colors, 1)
    if (level === 'simple') assert.equal(passes, 1)
    else assert.ok(passes > 1)
    assert.equal(depths, level === 'simple' ? 0 : 1)
  }
  console.log('Only the active frame survives quality and load changes')
} finally {
  await browser.close()
}
