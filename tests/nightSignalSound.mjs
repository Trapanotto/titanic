import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.shots = []
    const connect = AudioNode.prototype.connect
    const links = new WeakMap()
    AudioNode.prototype.connect = function (target, ...rest) {
      links.set(this, target)
      return connect.call(this, target, ...rest)
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.abs(this.buffer.duration - 1.8) < 0.001) {
        const gain = links.get(this)
        const pan = links.get(gain)
        window.shots.push({ gain: gain.gain.value, pan: pan.pan?.value, at: this.context.currentTime })
      }
      return start.apply(this, args)
    }
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.check('#sound')
  await page.tap('#nightMix summary')
  await page.check('#stereo')
  await page.check('#captions')
  await page.tap('#shortScenes summary')
  await page.tap('#scene-deck')
  await page.tap('#skip')
  await page.waitForSelector('#event:text("zischt")')
  await page.keyboard.press('f')
  await page.waitForSelector('#event:text("Funken")')
  const shots = await page.evaluate(() => window.shots)
  assert.equal(shots.length, 2)
  assert.ok(shots[0].pan > 0 && shots[1].gain > shots[0].gain)
  assert.ok(shots[1].at - shots[0].at > 1.4)
  await page.tap('#pause')
  await page.uncheck('#sound')
  await page.tap('#resume')
  await page.tap('#skip')
  await page.waitForSelector('#event:text("zischt")')
  await page.waitForSelector('#event:text("Funken")')
  assert.equal(await page.evaluate(() => window.shots.length), 2)
  assert.deepEqual(errors, [])
  console.log('Two spatial signal sounds with timed captions, captions alone after muting OK')
} finally {
  await browser.close()
}
