// Observe both production workers and exercise the fallback without waiting
// for the real deadline (the timer itself is covered by background.test.mjs).
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  for (const blocked of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 980, height: 650 } })
    const errors = []
    page.setDefaultTimeout(95000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript((block) => {
      window.completed = []
      window.Worker = class extends Worker {
        constructor(url, options) {
          if (block) throw new Error('worker disabled')
          super(url, options)
          this.addEventListener('message', ({ data }) => {
            window.completed.push([
              data.id,
              Array.isArray(data.result) ? 'casting' : Object.keys(data.result)[0],
            ])
          })
        }
      }
    }, blocked)
    await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
    await page.click('#home.sailing [data-action=tour]')
    await page.waitForSelector('#minimap:visible')
    if (!blocked) await page.waitForFunction(() => window.completed.length >= 4, null, { timeout: 20000 })
    const replies = await page.evaluate(() => window.completed)
    console.log({ blocked, replies })
    assert.deepEqual(
      replies.map(([, key]) => key).sort(),
      blocked ? [] : ['casting', 'index', 'paint', 'pixels'],
    )
    assert.ok(replies.every(([id]) => Number.isInteger(id)))
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
