import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 850, height: 480 }, hasTouch: true })
  p.setDefaultTimeout(6500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 350))
  })
  const reduced = !!process.env.LAMP_REDUCED
  if (reduced) await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const locate = gl.getUniformLocation,
      upload = gl.uniform4fv
    const lights = new WeakSet()
    window.lamps = []
    gl.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name)
      if (location && name.startsWith('boatLights')) lights.add(location)
      return location
    }
    gl.uniform4fv = function (location, data, ...args) {
      if (lights.has(location)) {
        window.lamps.push(Array.from(data))
        if (window.lamps.length > 60) window.lamps.shift()
      }
      return upload.call(this, location, data, ...args)
    }
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.tap('#shortScenes summary')
  await p.tap('#scene-boat')
  await p.waitForSelector('#pause:visible')
  await p.keyboard.press('h')
  await p.waitForFunction(() => lamps.length >= 8)
  const samples = await p.evaluate(() => lamps)
  for (const index of [3, 7]) {
    assert.ok(samples.every((sample) => sample[index] > 1))
    assert.equal(new Set(samples.map((sample) => sample[index])).size === 1, reduced)
  }
  if (process.env.LAMP_FRAME) await p.screenshot({ path: process.env.LAMP_FRAME })
  await p.keyboard.press('h')
  await p.tap('#skip:text("Zum Ablegen")')
  await p.tap('#skip:text("Zum Rudern")')
  await p.waitForFunction(() => lamps.at(-1)[1] < 2 && lamps.at(-1)[5] > 5)
  await p.tap('#skip:text("Zum Epilog")')
  await p.tap('#dawnOpen')
  await p.waitForFunction(() => lamps.at(-1)[3] === 0 && lamps.at(-1)[7] === 0)
  await p.focus('#daybreak')
  await p.keyboard.press('Home')
  await p.waitForFunction(() => lamps.at(-1)[3] > 1 && lamps.at(-1)[7] > 1)
  assert.deepEqual(errors, [])
  console.log('Lantern reflections, launch and dawn OK', reduced ? 'steady' : 'animated')
} finally {
  await browser.close()
}
