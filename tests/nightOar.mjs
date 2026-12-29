import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(9000)
  await page.addInitScript(() => {
    window.hits = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.abs(this.buffer.duration - 0.16) < 0.001) {
        const samples = this.buffer.getChannelData(0)
        window.hits.push(Math.max(...samples.map(Math.abs)))
      }
      return start.apply(this, args)
    }
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.check('#sound')
  await page.tap('#shortScenes summary')
  await page.tap('#scene-boat')
  await page.tap('#skip:text("Zum Ablegen")')
  await page.tap('#skip:text("Zum Rudern")')
  await page.tap('#use')
  await page.waitForSelector('#cadence.ready')
  await page.keyboard.press('r')
  await page.waitForSelector('#beatHint:text("1/5")')
  await page.waitForSelector('#cadence.ready')
  const peaks = await page.evaluate(() => hits)
  assert.equal(peaks.length, 2)
  assert.ok(peaks[0] > 0.1 && peaks[0] <= 1 && peaks[0] === peaks[1])
  await page.waitForSelector('#beatHint:text("Takt neu setzen")')
  await page.tap('#pause')
  await page.uncheck('#sound')
  await page.tap('#resume')
  await page.tap('#use')
  await page.waitForSelector('#cadence.ready')
  assert.equal(await page.evaluate(() => hits.length), 2)
  assert.match(await page.innerText('#beatHint'), /1\/5/)
  console.log('Oar knock, timing, missed beat and mute OK')
} finally {
  await browser.close()
}
