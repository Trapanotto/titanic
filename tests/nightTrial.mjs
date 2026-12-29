import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true })
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.clips = {}
    const Native = window.Audio
    window.Audio = class extends Native {
      constructor(src) {
        super(src)
        window.clips[src.split('/').at(-1).split('.')[0]] = this
      }
    }
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#nightMix summary')
  assert.equal(await p.evaluate(() => Object.keys(clips).length), 0)
  await p.tap('#trialPlay')
  await p.waitForFunction(() => clips.engine?.volume > 0 && clips.engine.currentTime > 0)
  await p.selectOption('#trialPlace', 'Bootsdeck')
  await p.waitForFunction(() => clips.wind.volume > 0 && clips.engine.volume === 0)
  await p.tap('#trialEffect')
  await p.waitForFunction(() => clips.bell?.currentTime > 0)
  await p.selectOption('#trialPlace', 'Rettungsboot')
  await p.waitForFunction(() => clips.ocean3.volume > 0 && clips.bell.paused)
  await p.tap('#trialEffect')
  await p.waitForFunction(() => clips.dip?.currentTime > 0)
  await p.tap('#nightMix summary')
  await p.waitForFunction(() => Object.values(clips).every((a) => a.paused))
  assert.deepEqual(errors, [])
  console.log('On-demand cabin, deck, lifeboat, effects and stop OK')
} finally {
  await browser.close()
}
