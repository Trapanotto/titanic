import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  await page.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:5188/').href)
  const result = await page.evaluate(async () => {
    const { aside } = await import('/src/aside.ts')
    const { rippleField } = await import('/src/rippleField.ts')
    const job = aside('ripples')
    const reference = rippleField()
    const { data } = await job
    return {
      size: data.byteLength,
      firstDifference: data.findIndex((value, i) => value !== reference[i]),
    }
  })
  assert.deepEqual(result, { size: 256 * 256 * 4, firstDifference: -1 })
} finally {
  await browser.close()
}
