import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 500 } })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.controller = {
      index: 1,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }
    window.samples = 0
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        window.samples++
        return [null, controller]
      },
    })
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.click('#start')
  await p.waitForFunction(() => samples > 2)
  const press = async (i) => {
    const before = await p.evaluate((i) => {
      controller.buttons[i].pressed = true
      return samples
    }, i)
    await p.waitForFunction((n) => samples > n, before)
    await p.evaluate((i) => (controller.buttons[i].pressed = false), i)
  }
  await press(0)
  await p.waitForSelector('#use', { state: 'hidden' })
  await press(2)
  await p.waitForSelector('#lantern[aria-pressed="true"]')
  await press(3)
  await p.waitForSelector('#assist[aria-pressed="true"]')
  await p.evaluate(() => (controller.axes = [0, -0.97, 0.6, -0.7]))
  await p.waitForSelector('#assist[aria-pressed="false"]')
  await p.waitForTimeout(430)
  await press(9)
  await p.waitForSelector('#resume:visible')
  const save = await p.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(save.jacket && save.lantern)
  assert.ok(save.z < 11 && save.yaw < -0.1 && save.pitch > 0)
  assert.deepEqual(errors, [])
  console.log('Simulated standard gamepad movement, view, actions, guide override and pause OK')
} finally {
  await browser.close()
}
