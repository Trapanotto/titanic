import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const samples = []
  for (const adaptive of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 800, height: 480 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript((adaptive) => {
      localStorage.setItem('titanic.1912.settings', JSON.stringify({ adaptive, high: true }))
      const events = (window.events = [])
      const log = (name) => events.push({ name, ms: performance.now() })
      const fetch = window.fetch
      window.fetch = (file, options) => {
        if (typeof file === 'string' && file.endsWith('.webp')) log(file)
        return fetch(file, options)
      }
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        const probe = kind === 'webgl2' && this.width === 512 && this.height === 512 && !this.isConnected
        if (probe) log('probe')
        const gl = getContext.call(this, kind, ...args)
        if (probe && gl) {
          const read = gl.readPixels.bind(gl)
          gl.readPixels = (...args) => {
            read(...args)
            log('read')
          }
        }
        return gl
      }
    }, adaptive)
    await page.goto(new URL('?test&weak', process.env.URL || 'http://127.0.0.1:5188/').href)
    await page.click('#home.sailing [data-action=motion]')
    await page.waitForFunction(() => window.events.some((e) => e.name.includes('heads/')))
    const events = await page.evaluate(() => window.events)
    const probe = events.findIndex((e) => e.name === 'probe')
    const textures = events.filter((e) => e.name.endsWith('.webp') && !e.name.includes('heads/'))
    const reads = events.filter((e) => e.name === 'read')
    console.log({
      adaptive,
      reads: reads.length,
      probeMs: probe < 0 ? 0 : reads.at(-1).ms - events[probe].ms,
      texturesBeforeProbe:
        probe < 0 ? undefined : events.slice(0, probe).filter((e) => textures.includes(e)).length,
    })
    samples.push({ probe, reads, textures, events })
    assert.deepEqual(errors, [])
    await page.close()
  }
  const [auto, manual] = samples
  assert.ok(auto.reads.length >= 2)
  // At this viewport a sample under 9 ms is enough. Allow loaded machines
  // to take more samples, but never another read after a fast one.
  for (let i = 1; i < auto.reads.length - 1; i++) assert.ok(auto.reads[i + 1].ms - auto.reads[i - 1].ms >= 9)
  assert.ok(auto.textures.length >= 9)
  assert.ok(auto.textures.every((e) => auto.events.indexOf(e) < auto.probe))
  assert.equal(manual.probe, -1)
} finally {
  await browser.close()
}
