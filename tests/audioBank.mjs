import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { clipUrl, effects } from '../src/clips.ts'

const files = (await readdir(new URL('../public/audio/', import.meta.url))).filter((n) => n.endsWith('.mp3'))
const keys = ['C3', 'A3', 'Ds4', 'A4', 'Ds5'].map((n) => 'piano-' + n)
const names = [...effects, ...keys]
assert.deepEqual(files.sort(), names.map((n) => n + '.mp3').sort())
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(60000)
  await page.addInitScript(() => {
    window.played = new Map()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener(
        'playing',
        () => window.played.set(new URL(this.src).pathname.split('/').pop(), this),
        { once: true },
      )
      return play.call(this)
    }
  })
  const requested = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('.mp3')) requested.push(request.url())
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.uncheck('#sound')
  await page.click('#start')
  await page.waitForSelector('#use:visible')
  await page.click('#pause')
  assert.deepEqual(requested, [], 'Muted startup must not download audio')
  await page.reload()
  const stats = await page.evaluate(async (urls) => {
    const c = new OfflineAudioContext(2, 48000, 48000)
    const results = []
    for (const url of urls) {
      const response = await fetch(url)
      if (!response.ok) throw Error(url)
      const b = await c.decodeAudioData(await response.arrayBuffer())
      const samples = b.getChannelData(0)
      let peak = 0,
        squares = 0
      for (const x of samples) {
        peak = Math.max(peak, Math.abs(x))
        squares += x * x
      }
      const hits = [0.12, 0.619, 1.13, 1.649].map((t) => {
        const start = Math.round(t * b.sampleRate)
        return samples.subarray(start, start + 12000).some((v) => Math.abs(v) > 0.08)
      })
      results.push({
        peak,
        rms: Math.sqrt(squares / b.length),
        hits,
        seconds: b.duration,
        join: Math.abs(samples[0] - samples.at(-1)),
      })
    }
    return results
  }, names.map(clipUrl))
  for (const [i, n] of names.entries()) {
    const s = stats[i]
    assert.ok(s.peak < 1 && s.rms > 0.001, n + ' levels ' + JSON.stringify(s))
    if (n === 'wood') assert.ok(s.hits.every(Boolean))
    if (['wind', 'engine', 'ocean1'].includes(n)) assert.ok(s.join < 0.035, n + ' loop ' + s.join)
    if (keys.includes(n)) assert.ok(s.seconds > 2, n)
  }
  console.log(names.length, 'decoded samples, peak', Math.max(...stats.map((s) => s.peak)))
  await page.check('#sound')
  await page.click('#start')
  await page.waitForFunction(() =>
    ['impact', 'engine', 'wind', 'ocean1'].every((n) => window.played.has(n + '.mp3')),
  )
  await page.click('#pause')
  const silent = () => page.evaluate(() => [...window.played.values()].every((a) => a.paused))
  assert.ok(await silent())
  await page.uncheck('#sound')
  await page.click('#resume')
  await page.click('#use')
  assert.ok(await silent())
  await page.click('#pause')
  await page.check('#sound')
  await page.click('#resume')
  await page.waitForFunction(() => !window.played.get('engine.mp3').paused)
  await page.click('#assist')
  await page.click('#use')
  await page.waitForFunction(() => window.played.has('bell.mp3'))
  console.log('Night playback, pause, mute, resume and bell OK')
} finally {
  await browser.close()
}
