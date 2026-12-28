import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 520 } })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => window.qa?.world.state.id === 'promenade' && !qa.world.fitting)
  const result = await page.evaluate(() => {
    const { audio } = qa
    const f = audio.samples
    const params = new Set([
      audio.sea.gain,
      audio.wind.gain,
      audio.tap.gain,
      audio.draught.gain,
      audio.flue.pan,
      audio.motor.gain,
      f.motor.gain,
      f.wind.gain,
      f.waves.gain,
      f.filter.frequency,
      f.bass.frequency,
    ])
    const orig = AudioParam.prototype.setTargetAtTime
    let count = 0
    AudioParam.prototype.setTargetAtTime = function (...args) {
      if (params.has(this)) count++
      return orig.apply(this, args)
    }
    try {
      const sample = (paused) => {
        count = 0
        for (let n = 0; n < 60; n++) audio.update('promenade', 1 + n / 60, false, paused)
        return count
      }
      const walking = sample(false)
      const paused = sample(true)
      const resting = sample(true)
      const resumed = sample(false)
      return { walking, paused, resting, resumed }
    } finally {
      AudioParam.prototype.setTargetAtTime = orig
    }
  })
  console.log(result)
  assert.ok(result.walking >= 175 && result.walking < 200)
  assert.ok(result.paused > 0 && result.paused <= 11)
  assert.equal(result.resting, 0)
  assert.ok(result.resumed >= 180 && result.resumed < 200)
  // Compare gain envelopes, including a rate change at a constant target.
  const { difference, peak } = await page.evaluate(async () => {
    const { ambientTarget } = await import('/src/ambientTarget.ts')
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const source = ctx.createConstantSource()
    const merger = ctx.createChannelMerger(2)
    for (let channel = 0; channel < 2; channel++) {
      const gain = ctx.createGain()
      gain.gain.value = 0
      source.connect(gain).connect(merger, 0, channel)
      for (let frame = 0; frame < 60; frame++) {
        const level = frame < 32 ? 0.7 : frame < 48 ? 0 : 0.3
        const rate = frame < 12 ? 0.32 : 0.09
        if (channel) ambientTarget(gain.gain, level, frame / 60, rate)
        else gain.gain.setTargetAtTime(level, frame / 60, rate)
      }
    }
    merger.connect(ctx.destination)
    source.start()
    const buffer = await ctx.startRendering()
    const reduced = buffer.getChannelData(1)
    const difference = buffer
      .getChannelData(0)
      .reduce((max, value, i) => Math.max(max, Math.abs(value - reduced[i])), 0)
    return { difference, peak: reduced.reduce((max, value) => Math.max(max, value), 0) }
  })
  console.log('Maximum gain difference', difference)
  assert.ok(peak > 0.65 && peak <= 0.7)
  // Re-starting the exponential in the reference introduces slight rounding.
  // Bound the change to half a thousandth of full scale over every sample.
  assert.ok(difference < 0.0005)
  const sounds = await page.evaluate(async () => {
    const { RoomSounds } = await import('/src/roomSounds.ts')
    const peaks = []
    for (const id of ['restaurant', 'library', 'engine', 'hall3']) {
      const ctx = new OfflineAudioContext(2, 48000 * 3, 48000)
      const noise = ctx.createBuffer(1, 48000, 48000)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const bus = ctx.createGain()
      bus.connect(ctx.destination)
      const room = new RoomSounds()
      const fire = () => room.update(ctx, bus, noise, id, true, { period: 'day', cabin: id === 'hall3' })
      fire()
      const stop = ctx.suspend(2)
      const render = ctx.startRendering()
      await stop
      fire()
      await ctx.resume()
      const result = await render
      peaks.push(result.getChannelData(0).reduce((m, n) => Math.max(m, Math.abs(n)), 0))
    }
    return peaks
  })
  console.log('Room sound peaks', sounds)
  assert.ok(sounds.every((n) => n > 0.001 && n < 1))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
