import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'reception')
await mkdir(dir, { recursive: true })
const errors = [],
  requests = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('request', (r) => {
  if (/piano-|guise\.jpg/.test(r.url())) requests.push(r.url())
})
const move = (x, z, yaw, pitch) =>
  page.evaluate(
    (p) => {
      const state = qa.world.state
      if (!state.floor.clear(p.x, p.z)) throw Error('Blocked ' + JSON.stringify(p))
      Object.assign(state.view, p)
    },
    { x, z, yaw, pitch },
  )
const shot = async (name) => {
  await page.waitForTimeout(340)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  console.log(name, await page.evaluate(() => qa.world.state.action?.kind))
}
const action = (kind) => page.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5500 })
try {
  // The tour begins next door. Out here nothing of the reception room is needed.
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&raum=bootsdeck')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  assert.deepEqual(requests, [])
  const art = page.waitForResponse((r) => r.url().endsWith('guise.jpg'))
  await page.evaluate(() => qa.go('reception'))
  assert.ok((await art).ok())
  await move(0, 7.1, 0, -0.068)
  await shot('entry')
  await move(0.18, 3.6, 0.068, -0.1)
  await shot('hanging')
  await move(-3.78, -5.968, 0.002, -0.1)
  await shot('arch')
  await move(3.026, 3.53, -3.025, -0.081)
  await shot('stair')
  await move(5.45, 1.753, -1.725, -0.18)
  await shot('middle')
  await move(12.91, 0.015, -1.231, -0.173)
  await shot('window')
  await move(-5.337, 2.241, 1.625, -0.401)
  await shot('seating')
  await move(-7.383, 3.887, 0.022, -0.494)
  await shot('teapot')
  await move(-11.68, -3.984, 0.072, -0.239)
  await shot('piano')
  assert.equal(requests.length, 1)
  await page.evaluate(() => {
    const c = qa.audio.ctx
    const create = c.createBufferSource.bind(c)
    window.keys = []
    c.createBufferSource = () => {
      const source = create()
      const start = source.start.bind(source)
      source.start = (...args) => {
        if (args.length === 1 && source.buffer?.duration > 1 && source.buffer.numberOfChannels === 2) {
          const data = source.buffer.getChannelData(0)
          let peak = 0
          for (let j = 0; j < Math.min(data.length, c.sampleRate * 0.3); j++)
            peak = Math.max(peak, Math.abs(data[j]))
          keys.push({ peak, rate: source.playbackRate.value, time: args[0] })
        }
        return start(...args)
      }
      return source
    }
  })
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await shot('keys')
  await page.waitForFunction(() => keys.length >= 31, undefined, { timeout: 4300 })
  const first = await page.evaluate(() => keys.slice())
  console.log('First phrase', first.length, 'events', Math.max(...first.map((k) => k.peak)), 'peak')
  assert.equal(requests.length, 6)
  assert.ok(first.some((k) => k.peak > 0.018))
  await page.keyboard.press('r')
  await action('sit')
  await page.evaluate(() => {
    keys.length = 0
  })
  await page.keyboard.press('r')
  await action('rise')
  const next = await page.evaluate(() => keys.slice())
  assert.equal(first.length, next.length)
  assert.notDeepEqual(
    first.map((k) => k.rate),
    next.map((k) => k.rate),
  )
  assert.equal(requests.length, 6)
  await page.keyboard.press('r')
  await action('sit')
  await move(-3.78, -7.42, 0, -0.07)
  await action('passage')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.id === 'dining')
  assert.ok(await page.evaluate(() => qa.world.state.view.x > 0))
  await move(3.78, -16.34, 0, -0.06)
  await action('passage')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.id === 'reception')
  assert.ok(await page.evaluate(() => qa.world.state.view.x < 0))
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
